import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Search, FileSpreadsheet, ImagePlus, X, Tag, ScanLine, MapPin, Layers3, CheckCircle2, CircleHelp, Upload, Sparkles, BrainCircuit, LoaderCircle } from "lucide-react";
import { analyzeLabelImage } from "../lib/analyze-label";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "TagID — Identifique suas etiquetas" }, { name: "description", content: "Leia, organize e identifique etiquetas com o TagID." }] }),
  component: Index,
});

type LabelItem = { id: string; file: File; preview: string; product: string; color: string; chassis: string; labelType: "K-03" | "C2" | "CONFERIR"; confidence?: "alta" | "media" | "baixa" };

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Não foi possível abrir a imagem."));
    reader.onerror = () => reject(new Error("Não foi possível ler esta foto."));
    reader.readAsDataURL(file);
  });
}

function Index() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<LabelItem[]>([]);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"scan" | "list">("scan");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState("");
  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const images = Array.from(files).filter(file => file.type.startsWith("image/"));
    setItems(current => [...current, ...images.map(file => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), product: "", color: "", chassis: "", labelType: "CONFERIR" as const }))]);
    setAnalysisMessage("");
  };
  const updateItem = (id: string, field: "product" | "color" | "chassis" | "labelType", value: string) => setItems(current => current.map(item => item.id === id ? { ...item, [field]: value } : item));
  const removeItem = (id: string) => setItems(current => { const target = current.find(item => item.id === id); if (target) URL.revokeObjectURL(target.preview); return current.filter(item => item.id !== id); });
  const visibleItems = useMemo(() => items.filter(item => [item.file.name, item.product, item.color, item.chassis].join(" ").toLowerCase().includes(query.toLowerCase())), [items, query]);
  const readyCount = items.filter(item => item.product && item.color && item.chassis && item.labelType !== "CONFERIR").length;

  const runAiAnalysis = async () => {
    if (!items.length || analyzing) return;
    setAnalyzing(true);
    setAnalysisMessage("A IA está analisando as etiquetas e procurando os campos Model, Color e Frame No.");
    let completed = 0;
    for (const item of items) {
      try {
        const image = await fileToDataUrl(item.file);
        const result = await analyzeLabelImage({ data: { image } });
        setItems(current => current.map(currentItem => currentItem.id === item.id ? {
          ...currentItem,
          product: result.model,
          color: result.color,
          chassis: result.chassis,
          labelType: result.labelType,
          confidence: result.confidence,
        } : currentItem));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Falha ao analisar uma das fotos.";
        setAnalysisMessage(message);
        if (message.includes("OPENAI_API_KEY")) break;
      }
      completed += 1;
    }
    setAnalyzing(false);
    setAnalysisMessage(current => current.includes("OPENAI_API_KEY") ? current : `Análise concluída: ${completed} de ${items.length} foto(s) processadas. Confira os campos marcados como CONFERIR.`);
    setActiveTab("list");
  };

  return <main className="tagid-shell">
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="TagID início"><span className="brand-mark"><Tag size={22} strokeWidth={2.5}/></span><span>Tag<span className="brand-accent">ID</span></span></a>
      <div className="workspace-label">ESPAÇO DE TRABALHO</div>
      <button className={`nav-item ${activeTab === "scan" ? "active" : ""}`} onClick={() => setActiveTab("scan")}><ScanLine size={18}/> Ler etiquetas</button>
      <button className={`nav-item ${activeTab === "list" ? "active" : ""}`} onClick={() => setActiveTab("list")}><Layers3 size={18}/> Etiquetas selecionadas <span className="nav-count">{items.length}</span></button>
      <div className="sidebar-bottom"><div className="privacy-icon"><CheckCircle2 size={16}/></div><div><strong>Privacidade em primeiro lugar</strong><small>As fotos são enviadas ao serviço de IA para análise e não são armazenadas pelo TagID.</small></div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {activeTab === "scan" ? "Leitura de etiquetas" : "Etiquetas selecionadas"}</div><div className="topbar-right"><span className="status-dot"/> IA visual · análise de etiquetas</div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> IDENTIFICAÇÃO COM INTELIGÊNCIA ARTIFICIAL</div><h1>{activeTab === "scan" ? "Suas etiquetas, organizadas." : "Etiquetas selecionadas"}</h1><p className="subtitle">{activeTab === "scan" ? "Envie fotos e deixe a IA localizar modelo, cor e chassi na etiqueta." : "A IA preenche os dados automaticamente. Revise somente o que precisar de conferência."}</p></div><div className="header-stat"><span>{items.length.toString().padStart(2,"0")}</span><small>FOTOS ADICIONADAS</small></div></div>
        {activeTab === "scan" ? <div className="scan-layout">
          <div className="upload-card"><div className="upload-icon"><ScanLine size={25}/></div><h2>Comece adicionando suas fotos</h2><p>Use um único botão. No iPhone, escolha Câmera, Fototeca ou Arquivos no menu do próprio sistema.</p><button className="primary-button" onClick={() => inputRef.current?.click()}><ImagePlus size={18}/> Selecionar fotos</button><input ref={inputRef} className="hidden-input" type="file" accept="image/*" multiple onChange={event => { addFiles(event.target.files); event.currentTarget.value = ""; }}/><div className="upload-divider"><span>IA VISUAL</span></div><div className="drop-hint"><BrainCircuit size={16}/> A IA procura os três campos diretamente na imagem</div><div className="supported-formats">JPG, PNG, WEBP • Seleção múltipla</div></div>
          <div className="side-info"><div className="info-card"><div className="info-card-icon"><Tag size={18}/></div><div><strong>O que a IA identifica</strong><p>Model · Color · Frame No.<br/>Ignora peso, caixa e QR Code.</p></div></div><div className="info-card"><div className="info-card-icon purple"><FileSpreadsheet size={18}/></div><div><strong>Planilha organizada</strong><p>Modelo, Cor e Chassi — uma linha por foto.</p></div></div><div className="tip-card"><CircleHelp size={17}/><p>Se a IA não tiver certeza, o campo fica vazio para conferência. Nenhum dado é inventado.</p></div></div>
          {items.length > 0 && <><div className="recent-panel"><div><strong>Fotos selecionadas</strong><span>{items.length} arquivo(s) prontos para análise</span></div><button className="text-button" onClick={() => setActiveTab("list")}>Revisar lista <span>→</span></button></div><div className="ai-action-panel scan-ai-action"><div><strong><BrainCircuit size={17}/> Pronto para identificar suas etiquetas?</strong><small>A IA vai procurar Modelo, Cor e Chassi diretamente nas fotos.</small></div><button className="primary-button" onClick={runAiAnalysis} disabled={analyzing || !items.length}>{analyzing ? <><LoaderCircle size={17} className="spin"/> Analisando...</> : <><Sparkles size={17}/> Analisar etiquetas com IA</>}</button></div>{analysisMessage && <div className="ai-status" role="status">{analysisMessage}</div>}</>}
        </div> : <div className="list-panel">
          <div className="list-toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por arquivo, produto, cor ou chassi..."/></div><button className="outline-button" onClick={() => inputRef.current?.click()}><Upload size={16}/> Adicionar fotos</button><input ref={inputRef} className="hidden-input" type="file" accept="image/*" multiple onChange={event => { addFiles(event.target.files); event.currentTarget.value = ""; }}/></div>
          <div className="ai-action-panel"><div><strong><BrainCircuit size={17}/> Leitura por IA visual</strong><small>Analisa cada foto e extrai somente Model, Color e Frame No.</small></div><button className="primary-button" onClick={runAiAnalysis} disabled={analyzing || !items.length}>{analyzing ? <><LoaderCircle size={17} className="spin"/> Analisando...</> : <><Sparkles size={17}/> Analisar etiquetas com IA</>}</button></div>
          {analysisMessage && <div className="ai-status" role="status">{analysisMessage}</div>}
          {visibleItems.length === 0 ? <div className="empty-state"><ImagePlus size={30}/><strong>Nenhuma foto por aqui</strong><p>Adicione imagens para começar a organizar suas etiquetas.</p><button className="primary-button" onClick={() => inputRef.current?.click()}>Selecionar fotos</button></div> : <div className="label-grid">{visibleItems.map(item => <article className="label-card" key={item.id}>
            <div className="label-photo"><img src={item.preview} alt={item.file.name}/><button className="remove-button" onClick={() => removeItem(item.id)} aria-label="Remover foto"><X size={15}/></button><span className={`type-pill ${item.labelType === "K-03" ? "white-type" : item.labelType === "C2" ? "yellow-type" : ""}`}>{item.labelType}</span></div>
            <div className="label-card-body"><div className="file-name" title={item.file.name}>{item.file.name}</div><label>Modelo<input value={item.product} onChange={e => updateItem(item.id,"product",e.target.value)} placeholder="Extraído de Model"/></label><label>Cor<input value={item.color} onChange={e => updateItem(item.id,"color",e.target.value)} placeholder="Extraída de Color"/></label><label>Chassi / Frame No.<input value={item.chassis} onChange={e => updateItem(item.id,"chassis",e.target.value)} placeholder="Abaixo do código de barras"/></label><label>Tipo físico<select value={item.labelType} onChange={e => updateItem(item.id,"labelType",e.target.value)}><option value="CONFERIR">Conferir</option><option value="K-03">Branca · K-03</option><option value="C2">Amarela · C2</option></select></label>{item.confidence && <small className="ai-confidence">Confiança da IA: {item.confidence}</small>}</div>
          </article>)}</div>}
          <div className="export-bar"><div><strong>{readyCount} de {items.length} registros identificados</strong><small>Confira os dados antes de exportar.</small></div><button className="primary-button" disabled><FileSpreadsheet size={18}/> Gerar planilha .xlsx</button></div>
        </div>}
        <footer className="page-footer"><span>TagID © 2026</span><span><MapPin size={13}/> Identifique. Organize. Encontre.</span></footer>
      </div>
    </section>
  </main>;
}
