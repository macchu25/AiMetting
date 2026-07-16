import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';

// Initialize Gemini API
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
    console.warn('WARNING: Gemini API Key is missing. Using mock AI services.');
    return null;
  }
  return new GoogleGenerativeAI(apiKey);
};

/**
 * Transcribes audio and extracts meeting insights in one single structured call.
 * @param {Buffer} fileBuffer The audio file buffer
 * @param {string} mimeType The mime type (e.g. audio/mp3, audio/wav, audio/mpeg)
 * @param {Date} meetingDate The date of the meeting to calculate natural language relative deadlines
 */
export const analyzeMeetingAudio = async (fileBuffer, mimeType, meetingDate = new Date()) => {
  const genAI = getGenAI();
  const dateStr = meetingDate.toISOString().split('T')[0];

  if (!genAI) {
    // Return mock data for testing if no API key is set
    return getMockAnalysis(dateStr);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
      You are an expert AI meeting assistant. Listen to this meeting recording and do the following:
      1. Transcribe the audio, identifying different speakers based on voice characteristics (e.g., "Speaker A", "Speaker B", or actual names if they introduce themselves).
      2. Group the transcription into coherent consecutive segments of speech with speaker labels.
      3. Create a concise executive summary of the meeting.
      4. List the key decisions made.
      5. Identify all tasks and Action Items mentioned in the meeting. For each action item, extract:
         - description: clear, actionable task description
         - assignedTo: who is responsible (use names if mentioned, otherwise 'Unassigned')
         - priority: priority level ('high', 'medium', or 'low')
         - deadline: deadline for the task. Parse relative natural language date terms mentioned in the meeting (like "tomorrow", "next Monday", "by end of next week", "Friday") based on the meeting date which is: ${dateStr}. Convert this deadline into ISO YYYY-MM-DD format.

      Format the entire response as a single, valid JSON object matching this schema:
      {
        "title": "A short descriptive title for the meeting based on the content",
        "duration": 30, // estimated duration in minutes based on audio length
        "transcript": [
          { "speaker": "Speaker name or label", "text": "spoken text" }
        ],
        "summary": "Executive summary paragraph",
        "keyDecisions": [
          "Decision statement 1",
          "Decision statement 2"
        ],
        "actionItems": [
          {
            "description": "Task description",
            "assignedTo": "Assignee name",
            "priority": "high" | "medium" | "low",
            "deadline": "YYYY-MM-DD" // or null if not mentioned
          }
        ]
      }
    `;

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                data: fileBuffer.toString('base64'),
                mimeType: mimeType
              }
            },
            { text: prompt }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json'
      }
    });

    const responseText = result.response.text();
    return JSON.parse(responseText);
  } catch (error) {
    console.error('Error analyzing audio with Gemini:', error);
    throw error;
  }
};

/**
 * Chats with the meeting data using RAG (Retrieval-Augmented Generation).
 * Passes relevant transcripts + meeting summaries in the context.
 * @param {string} userMessage The user's query
 * @param {Array} chatHistory The previous logs of chat messages
 * @param {Array} targetMeetings The meetings and their transcripts relevant to the chat
 */
export const chatWithMeetingContext = async (userMessage, chatHistory, targetMeetings) => {
  const genAI = getGenAI();
  if (!genAI) {
    return 'This is a mock response because the GEMINI_API_KEY is not configured. Ask me anything, and when a key is provided I can retrieve information from: ' + targetMeetings.map(m => m.title).join(', ');
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Format target meeting details and transcripts as context
    let context = 'Here is the context about the meetings discussion:\n\n';
    targetMeetings.forEach((meeting, idx) => {
      context += `### Meeting ${idx + 1}: ${meeting.title}\n`;
      context += `Date: ${meeting.date.toISOString().split('T')[0]}\n`;
      context += `Summary: ${meeting.summary}\n`;
      context += `Key Decisions:\n${meeting.keyDecisions.map(d => `- ${d}`).join('\n')}\n`;
      context += `Transcript:\n`;
      meeting.transcript.forEach(seg => {
        context += `[${seg.speaker}]: ${seg.text}\n`;
      });
      context += '\n-------------------\n\n';
    });

    // Format chat history
    let historyContext = 'Here is the conversation history so far:\n';
    chatHistory.slice(-5).forEach(h => {
      historyContext += `User: ${h.message}\nAI: ${h.response}\n`;
    });

    const prompt = `
      ${context}

      ${historyContext}
      User: ${userMessage}

      Answer the user's question based strictly on the meeting context provided.
      If the information is not present in the meeting context, politely state that you cannot find it in the transcript.
      Keep the tone professional, helpful, and concise.
    `;

    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error('Error in chat service:', error);
    throw error;
  }
};

// Helper mock response function
function getMockAnalysis(dateStr) {
  return {
    title: 'Daily Standup & Sprint Planning',
    duration: 12,
    transcript: [
      { speaker: 'Hoang', text: 'Chào mọi người, hôm nay chúng ta họp về tiến độ Sprint 2 và các API backend cần làm.' },
      { speaker: 'Nhung', text: 'Chào anh Hoang, em đã hoàn thành xong phần Schema cho MongoDB rồi. Hôm nay em sẽ viết xong các route Auth và APIs cho Meeting.' },
      { speaker: 'Hoang', text: 'Tốt quá Nhung. Về deadline thì phần API này cần hoàn thành vào thứ Hai tới nhé, tức là ngày 20 tháng 7.' },
      { speaker: 'Nhung', text: 'Dạ vâng, thứ Hai tới em sẽ push code lên staging.' },
      { speaker: 'Hoang', text: 'Còn về Web Dashboard, anh sẽ code Next.js phần layout và charts hôm nay và ngày mai để kịp demo cuối tuần.' },
      { speaker: 'Nhung', text: 'Vâng, anh phân công luôn tasks trên bảng Kanban đi ạ.' }
    ],
    summary: 'Cuộc họp thảo luận về tiến độ Sprint 2 và triển khai API backend cho hệ thống Meeting AI. Nhung đã xong phần Schema và sẽ tập trung vào API Auth/Meeting. Hoang sẽ phụ trách thiết kế giao diện Web Dashboard bằng Next.js.',
    keyDecisions: [
      'Nhung chịu trách nhiệm chính backend API.',
      'Hoang đảm nhận code giao diện Web Next.js dashboard.'
    ],
    actionItems: [
      {
        description: 'Hoàn thành các API Auth và Meetings',
        assignedTo: 'Nhung',
        priority: 'high',
        deadline: '2026-07-20'
      },
      {
        description: 'Thiết kế giao diện Next.js Web Dashboard & Biểu đồ',
        assignedTo: 'Hoang',
        priority: 'medium',
        deadline: '2026-07-17'
      }
    ]
  };
}
