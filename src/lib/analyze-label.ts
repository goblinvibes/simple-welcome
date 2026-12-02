import { createServerFn } from "@tanstack/react-start";

type AnalysisResult = {
  model: string;
  color: string;
  chassis: string;
  labelType: "K-03" | "C2" | "CONFERIR";
  confidence: "alta" | "media" | "baixa";
};

export const analyzeLabelImage = createServerFn({ method: "POST" })
  .inputValidator((data: { image: string }) => {
    if (!data.image?.startsWith("data:image/")) {
      throw new Error("Envie uma imagem válida.");
    }
    if (data.image.length > 12_000_000) {
      throw new Error("A imagem é muito grande. Envie uma foto menor que 8 MB.");
    }
    return data;
  })
  .handler(async ({ data }): Promise<AnalysisResult> => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("A IA ainda não foi ativada. Configure OPENAI_API_KEY nas variáveis secretas do servidor.");
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_VISION_MODEL || "gpt-4.1-mini",
        input: [{
          role: "user",
          content: [
            {
              type: "input_text",
              text: [
                "Analise visualmente esta foto de uma etiqueta de caixa.",
                "Extraia exclusivamente os três valores impressos nos campos identificados pelos rótulos Model, Color e Frame No.",
                "Model: copie o valor ao lado do rótulo Model, sem incluir adesivos sobrepostos.",
                "Color: copie somente o valor ao lado de Color. Preserve o nome da cor em português; se houver português e chinês, use apenas português.",
                "Frame No.: copie o número alfanumérico impresso imediatamente abaixo do código de barras na linha Frame No. Não use o QR code, Carton No., códigos inferiores, peso ou outros números.",
                "Identifique também o tipo físico: etiqueta branca = K-03; etiqueta amarela = C2; se não tiver certeza, CONFERIR.",
                "Não adivinhe. Se um campo estiver ilegível ou ausente, retorne string vazia para ele. Responda somente com JSON válido com as chaves model, color, chassis, labelType e confidence. confidence deve ser alta, media ou baixa."
              ].join("\n"),
            },
            { type: "input_image", image_url: data.image, detail: "high" },
          ],
        }],
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("OpenAI vision request failed:", response.status, detail);
      throw new Error("Não foi possível analisar a foto com a IA. Tente novamente.");
    }

    const payload = await response.json() as {
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
      output_text?: string;
    };
    const outputText = payload.output_text || payload.output
      ?.flatMap((item) => item.content || [])
      .find((part) => part.type === "output_text")?.text;

    if (!outputText) throw new Error("A IA não retornou dados legíveis para esta etiqueta.");

    const jsonText = outputText.replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
    const parsed = JSON.parse(jsonText) as Partial<AnalysisResult>;
    const allowedTypes = ["K-03", "C2", "CONFERIR"];
    const allowedConfidence = ["alta", "media", "baixa"];

    return {
      model: typeof parsed.model === "string" ? parsed.model.trim() : "",
      color: typeof parsed.color === "string" ? parsed.color.trim() : "",
      chassis: typeof parsed.chassis === "string" ? parsed.chassis.replace(/\s/g, "").toUpperCase() : "",
      labelType: allowedTypes.includes(parsed.labelType || "") ? parsed.labelType as AnalysisResult["labelType"] : "CONFERIR",
      confidence: allowedConfidence.includes(parsed.confidence || "") ? parsed.confidence as AnalysisResult["confidence"] : "baixa",
    };
  });
