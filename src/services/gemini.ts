import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const getEmbedding = async (text: string) => {
  const result = await ai.models.embedContent({
    model: "gemini-embedding-2-preview",
    contents: [{ parts: [{ text }] }]
  });
  return result.embeddings[0].values;
};

export const generateSuggestion = async (
  tenderSpec: string, 
  relevantProducts: any[], 
  pastDecisions: any[]
) => {
  const productContext = relevantProducts.map(p => 
    `Code: ${p.item_code}\nName: ${p.product_name}\nDescription: ${p.description}\nAttributes: ${JSON.stringify(p.normalized_attributes)}`
  ).join('\n---\n');

  const decisionContext = pastDecisions.length > 0 
    ? pastDecisions.map(d => 
        `Requirement: ${d.original_requirement}\nRecommended Code: ${d.product_code}\nStatus: ${d.status}\nRemark: ${d.remark}`
      ).join('\n---\n')
    : "No past admin decisions found.";

  const prompt = `
You are a medical tender expert. Compare the USER TENDER SPEC with the AVAILABLE PRODUCTS.

RULES:
1. Check the 'PAST ADMIN DECISIONS'. If an admin previously said a product is an acceptable substitute or matches a specific requirement pattern, follow that rule and mark it as 'Comply'. This is the most important "self-learning" rule.
2. If the spec matches exactly or fits an accepted substitution pattern, mark as 'Comply'.
3. If there is a meaningful mismatch (size, material, length) and no past decision covers it, mark as 'Deviated' and explain why.
4. Always provide the best product code from the catalog.

USER TENDER SPEC:
${tenderSpec}

AVAILABLE PRODUCTS:
${productContext}

PAST ADMIN DECISIONS (LEARNED RULES):
${decisionContext}

Provide your analysis in the following JSON format:
{
  "bestMatchCode": "string",
  "productName": "string",
  "status": "Comply | Deviated",
  "deviations": ["string"],
  "remarks": "Explain the reasoning, mentioning if it was based on a past admin decision"
}
`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(response.text || '{}');
};
