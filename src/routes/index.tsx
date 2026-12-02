import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Search, FileSpreadsheet, ImagePlus, X, Tag, ScanLine, MapPin, Layers3, CheckCircle2, CircleHelp, Upload, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "TagID — Identifique suas etiquetas" }, { name: "description", content: "Leia, organize e identifique etiquetas com o TagID." }] }),
  component: Index,
});

type LabelItem = { id: string; file: File; preview: string; product: string; color: string; chassis: string; labelType: "K-03" | "C2" | "CONFERIR" };

function Index() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<LabelItem[]>([]);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"scan" | "list">("scan");
  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const images = Array.from(files).filter(file => file.type.startsWith("image/"));
    setItems(current => [...current, ...images.map(file => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), product: "", color: "", chassis: "", labelType: "CONFERIR" as const }))]);
    setActiveTab("list");
  };
  const updateItem = (id: string, field: "product" | "color" | "chassis" | "labelType", value: string) => setItems(current => current.map(item => item.id === id ? { ...item, [field]: value } : item));
  const removeItem = (id: string) => setItems(current => { const target = current.find(item => item.id === id); if (target) URL.revokeObjectURL(target.preview); return current.filter(item => item.id !== id); });
  const visibleItems = useMemo(() => items.filter(item => [item.file.name, item.product, item.color, item.chassis].join(" ").toLowerCase().includes(query.toLowerCase())), [items, query]);
  const readyCount = items.filter(item => item.product && item.color && item.chassis && item.labelType !== "CONFERIR").length;

  return <main className="tagid-shell">
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="TagID início"><span className="brand-mark"><Tag size={22} strokeWidth={2.5}/></span><span>Tag<span className="brand-accent">ID</span></span></a>
      <div className="workspace-label">ESPAÇO DE TRABALHO</div>
      <button className={`nav-item ${activeTab === "scan" ? "active" : ""}`} onClick={() => setActiveTab("scan")}><ScanLine size={18}/> Ler etiquetas</button>
      <button className={`nav-item ${activeTab === "list" ? "active" : ""}`} onClick={() => setActiveTab("list")}><Layers3 size={18}/> Etiquetas selecionadas <span className="nav-count">{items.length}</span></button>
      <div className="sidebar-bottom"><div className="privacy-icon"><CheckCircle2 size={16}/></div><div><strong>Privacidade em primeiro lugar</strong><small>As imagens ficam neste navegador.</small></div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {activeTab === "scan" ? "Leitura de etiquetas" : "Etiquetas selecionadas"}</div><div className="topbar-right"><span className="status-dot"/> Protótipo local</div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> IDENTIFICAÇÃO INTELIGENTE</div><h1>{activeTab === "scan" ? "Suas etiquetas, organizadas." : "Etiquetas selecionadas"}</h1><p className="subtitle">{activeTab === "scan" ? "Envie fotos das etiquetas e prepare os dados para identificação." : "Revise as informações de cada foto antes de exportar."}</p></div><div className="header-stat"><span>{items.length.toString().padStart(2,"0")}</span><small>FOTOS ADICIONADAS</small></div></div>
        {activeTab === "scan" ? <div className="scan-layout">
          <div className="upload-card"><div className="upload-icon"><ScanLine size={25}/></div><h2>Comece adicionando suas fotos</h2><p>Selecione uma ou várias imagens das etiquetas. Você poderá revisar os dados de cada uma.</p><button className="primary-button" onClick={() => inputRef.current?.click()}><ImagePlus size={18}/> Selecionar fotos</button><input ref={inputRef} className="hidden-input" type="file" accept="image/*" multiple capture="environment" onChange={event => { addFiles(event.target.files); event.currentTarget.value = ""; }}/><div className="upload-divider"><span>ou</span></div><div className="drop-hint"><Upload size={16}/> Use o botão acima para enviar imagens</div><div className="supported-formats">JPG, PNG, WEBP • Seleção múltipla</div></div>
          <div className="side-info"><div className="info-card"><div className="info-card-icon"><Tag size={18}/></div><div><strong>Classificação da etiqueta</strong><p>Etiqueta branca: K-03<br/>Etiqueta amarela: C2</p></div></div><div className="info-card"><div className="info-card-icon purple"><FileSpreadsheet size={18}/></div><div><strong>Planilha organizada</strong><p>Produto, Cor e Chassi — uma linha por foto.</p></div></div><div className="tip-card"><CircleHelp size={17}/><p>O tipo é definido pela cor física predominante da etiqueta, não pelo texto “Model”.</p></div></div>
          {items.length > 0 && <div className="recent-panel"><div><strong>Fotos adicionadas</strong><span>{items.length} arquivo(s)</span></div><button className="text-button" onClick={() => setActiveTab("list")}>Revisar lista <span>→</span></button></div>}
        </div> : <div className="list-panel">
          <div className="list-toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por arquivo, produto, cor ou chassi..."/></div><button className="outline-button" onClick={() => inputRef.current?.click()}><Upload size={16}/> Adicionar fotos</button><input ref={inputRef} className="hidden-input" type="file" accept="image/*" multiple onChange={event => { addFiles(event.target.files); event.currentTarget.value = ""; }}/></div>
          {visibleItems.length === 0 ? <div className="empty-state"><ImagePlus size={30}/><strong>Nenhuma foto por aqui</strong><p>Adicione imagens para começar a organizar suas etiquetas.</p><button className="primary-button" onClick={() => inputRef.current?.click()}>Selecionar fotos</button></div> : <div className="label-grid">{visibleItems.map(item => <article className="label-card" key={item.id}>
            <div className="label-photo"><img src={item.preview} alt={item.file.name}/><button className="remove-button" onClick={() => removeItem(item.id)} aria-label="Remover foto"><X size={15}/></button><span className={`type-pill ${item.labelType === "K-03" ? "white-type" : item.labelType === "C2" ? "yellow-type" : ""}`}>{item.labelType}</span></div>
            <div className="label-card-body"><div className="file-name" title={item.file.name}>{item.file.name}</div><label>Produto<input value={item.product} onChange={e => updateItem(item.id,"product",e.target.value)} placeholder="Produto"/></label><label>Cor (texto da etiqueta)<input value={item.color} onChange={e => updateItem(item.id,"color",e.target.value)} placeholder="Ex.: Preto"/></label><label>Chassi / Frame No.<input value={item.chassis} onChange={e => updateItem(item.id,"chassis",e.target.value)} placeholder="Número abaixo do código de barras"/></label><label>Tipo físico<select value={item.labelType} onChange={e => updateItem(item.id,"labelType",e.target.value)}><option value="CONFERIR">Conferir</option><option value="K-03">Branca · K-03</option><option value="C2">Amarela · C2</option></select></label></div>
          </article>)}</div>}
          <div className="export-bar"><div><strong>{readyCount} de {items.length} registros revisados</strong><small>Preencha os campos e confirme o tipo de etiqueta.</small></div><button className="primary-button" disabled><FileSpreadsheet size={18}/> Gerar planilha .xlsx</button></div>
        </div>}
        <footer className="page-footer"><span>TagID © 2026</span><span><MapPin size={13}/> Identifique. Organize. Encontre.</span></footer>
      </div>
    </section>
  </main>;
}
