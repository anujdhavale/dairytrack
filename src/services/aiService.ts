import { GoogleGenAI } from "@google/genai";
import { Customer, Delivery } from "../store";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateDairySummary(customers: Customer[], deliveries: Delivery[]) {
  const customerNames = customers.map(c => c.name).join(", ");
  const totalLiters = deliveries.reduce((sum, d) => sum + d.quantity, 0);
  const totalRevenue = deliveries.reduce((sum, d) => sum + d.totalAmount, 0);
  
  const prompt = `
    You are a dairy business consultant. Based on the following data for this month:
    - Customers: ${customerNames}
    - Total Liters Sold: ${totalLiters}
    - Total Revenue: ₹${totalRevenue}
    - Number of deliveries logged: ${deliveries.length}

    Provide a very concise, professional summary (max 3-4 bullet points) for the dairy owner. 
    Focus on:
    1. Business performance.
    2. Suggestion for growth.
    3. Customer retention tip.
    Keep it encouraging and brief.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("AI Generation Error:", error);
    return "Could not generate AI summary at this time.";
  }
}
