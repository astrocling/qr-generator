"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import QRCode from "qrcode";

type ECLevel = "L" | "M" | "Q" | "H";

interface LogoState {
  img: HTMLImageElement;
  name: string;
  dataUrl: string;
}

export default function QRGenerator() {
  const [text, setText] = useState("https://example.com");
  const [size, setSize] = useState(220);
  const [fg, setFg] = useState("#000000");
  const [bg, setBg] = useState("#ffffff");
  const [ecLevel, setEcLevel] = useState<ECLevel>("H");
  const [ecLocked, setEcLocked] = useState(false);
  const [logo, setLogo] = useState<LogoState | null>(null);
  const [logoSize, setLogoSize] = useState(22);
  const [logoBg, setLogoBg] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  //const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const generateQR = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const activeText = text.trim() || "https://example.com";

    // Render QR to offscreen canvas via qrcode library
    const offscreen = document.createElement("canvas");
    await QRCode.toCanvas(offscreen, activeText, {
      width: size,
      errorCorrectionLevel: ecLevel,
      color: { dark: fg, light: bg },
      margin: 1,
    });

    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(offscreen, 0, 0);

    if (logo) {
      const logoArea = size * (logoSize / 100);
      const lx = (size - logoArea) / 2;
      const ly = (size - logoArea) / 2;

      if (logoBg) {
        const pad = logoArea * 0.12;
        const rx = lx - pad;
        const ry = ly - pad;
        const rw = logoArea + pad * 2;
        const rh = logoArea + pad * 2;
        const r = 6;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(rx + r, ry);
        ctx.lineTo(rx + rw - r, ry);
        ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
        ctx.lineTo(rx + rw, ry + rh - r);
        ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
        ctx.lineTo(rx + r, ry + rh);
        ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
        ctx.lineTo(rx, ry + r);
        ctx.quadraticCurveTo(rx, ry, rx + r, ry);
        ctx.closePath();
        ctx.fill();
      }

      const aspect = logo.img.naturalWidth / logo.img.naturalHeight;
      const dw = aspect >= 1 ? logoArea : logoArea * aspect;
      const dh = aspect >= 1 ? logoArea / aspect : logoArea;
      ctx.drawImage(
        logo.img,
        lx + (logoArea - dw) / 2,
        ly + (logoArea - dh) / 2,
        dw,
        dh
      );
    }
  }, [text, size, fg, bg, ecLevel, logo, logoSize, logoBg]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(generateQR, 150);
    return () => clearTimeout(debounceRef.current);
  }, [generateQR]);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        setLogo({ img, name: file.name, dataUrl });
        setEcLevel("H");
        setEcLocked(true);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function removeLogo() {
    setLogo(null);
    setEcLocked(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function downloadPNG() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "qrcode.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function downloadSVG() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><image width="${size}" height="${size}" xlink:href="${dataUrl}"/></svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = "qrcode.svg";
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }

  const ecLevels: ECLevel[] = ["L", "M", "Q", "H"];

  return (
    <main className="min-h-screen bg-[#0e0e0e] text-[#f0ede8] px-6 py-10 font-sans">
      <div className="max-w-[900px] mx-auto">

        {/* Header */}
        <div className="flex items-baseline gap-3 mb-10">
          <h1 className="text-3xl font-bold tracking-tight font-display">QR</h1>
          <span className="font-mono text-[11px] text-[#888] border border-[#333] px-2 py-0.5 rounded tracking-widest">
            generator
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

          {/* Left Panel */}
          <div className="bg-[#161616] border border-[#2a2a2a] rounded-2xl p-5 space-y-5">

            {/* Content */}
            <div>
              <p className="font-mono text-[10px] tracking-[0.12em] text-[#555] uppercase mb-3">
                content &amp; options
              </p>
              <label className="block font-mono text-[12px] text-[#777] mb-1.5">
                URL or text
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="https://your-link.com"
                rows={3}
                className="w-full bg-[#0e0e0e] border border-[#2a2a2a] rounded-lg text-[#f0ede8] font-mono text-[13px] px-3 py-2.5 resize-y outline-none focus:border-[#555] transition-colors"
              />
            </div>

            {/* EC Level */}
            <div>
              <label className="block font-mono text-[12px] text-[#777] mb-1.5">
                error correction
              </label>
              <div className="flex gap-1.5">
                {ecLevels.map((l) => (
                  <button
                    key={l}
                    onClick={() => { if (!ecLocked) setEcLevel(l); }}
                    disabled={ecLocked && l !== "H"}
                    className={`flex-1 font-mono text-[11px] py-1.5 rounded-md border transition-all
                      ${ecLevel === l
                        ? "bg-[#f0ede8] text-[#0e0e0e] border-[#f0ede8] font-medium"
                        : "bg-[#0e0e0e] text-[#777] border-[#2a2a2a]"}
                      ${ecLocked && l !== "H" ? "opacity-30 cursor-not-allowed" : "cursor-pointer hover:border-[#444]"}
                    `}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {ecLocked && (
                <p className="font-mono text-[10px] text-[#4a7c5a] mt-1.5">
                  auto-set to H — required for logo overlay
                </p>
              )}
            </div>

            {/* Size */}
            <div>
              <div className="flex justify-between font-mono text-[12px] text-[#777] mb-1.5">
                <span>size</span>
                <span className="text-[#f0ede8] font-medium">{size}px</span>
              </div>
              <input
                type="range"
                min={120}
                max={400}
                step={8}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full accent-[#f0ede8] cursor-pointer"
              />
            </div>

            {/* Colors */}
            <div className="space-y-2.5">
              {[
                { label: "foreground", value: fg, setter: setFg, hexId: "fg" },
                { label: "background", value: bg, setter: setBg, hexId: "bg" },
              ].map(({ label, value, setter }) => (
                <div key={label} className="flex items-center gap-2.5">
                  <label className="font-mono text-[12px] text-[#777] flex-1">{label}</label>
                  <input
                    type="color"
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    className="w-9 h-7 border border-[#333] rounded-md bg-transparent cursor-pointer p-0.5"
                  />
                  <span className="font-mono text-[11px] text-[#555] w-14">{value}</span>
                </div>
              ))}
            </div>

            {/* Divider */}
            <div className="border-t border-[#2a2a2a]" />

            {/* Logo Upload */}
            <div>
              <p className="font-mono text-[10px] tracking-[0.12em] text-[#555] uppercase mb-3">
                logo overlay
              </p>

              {!logo ? (
                <label className="block border border-dashed border-[#2a2a2a] rounded-xl p-4 text-center cursor-pointer hover:border-[#444] transition-colors">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <p className="font-mono text-[12px] text-[#888] font-medium mb-1">
                    click to upload logo
                  </p>
                  <p className="font-mono text-[11px] text-[#555]">
                    PNG, SVG, JPG — transparent PNG works best
                  </p>
                </label>
              ) : (
                <div className="border border-[#333] rounded-xl p-3">
                  <div className="flex items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logo.dataUrl}
                      alt="logo preview"
                      className="w-9 h-9 rounded-md object-contain bg-white p-0.5 border border-[#333]"
                    />
                    <span className="font-mono text-[11px] text-[#888] flex-1 truncate">
                      {logo.name}
                    </span>
                    <button
                      onClick={removeLogo}
                      className="font-mono text-[11px] text-[#555] hover:text-[#f0ede8] transition-colors px-1"
                    >
                      ✕ remove
                    </button>
                  </div>

                  {/* Logo Size */}
                  <div className="mt-3">
                    <div className="flex justify-between font-mono text-[12px] text-[#777] mb-1.5">
                      <span>logo size</span>
                      <span className="text-[#f0ede8] font-medium">{logoSize}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={30}
                      step={1}
                      value={logoSize}
                      onChange={(e) => setLogoSize(Number(e.target.value))}
                      className="w-full accent-[#f0ede8] cursor-pointer"
                    />
                  </div>

                  {/* Logo BG toggle */}
                  <div className="flex items-center gap-2.5 mt-3">
                    <span className="font-mono text-[12px] text-[#777] flex-1">
                      white padding behind logo
                    </span>
                    <button
                      onClick={() => setLogoBg(!logoBg)}
                      className={`relative w-8 h-[18px] rounded-full transition-colors ${
                        logoBg ? "bg-[#f0ede8]" : "bg-[#2a2a2a]"
                      }`}
                    >
                      <span
                        className={`absolute top-[3px] w-3 h-3 rounded-full transition-all ${
                          logoBg ? "left-[17px] bg-[#0e0e0e]" : "left-[3px] bg-[#555]"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel — Preview */}
          <div className="bg-[#161616] border border-[#2a2a2a] rounded-2xl p-5 flex flex-col items-center gap-5">
            <p className="font-mono text-[10px] tracking-[0.12em] text-[#555] uppercase self-start w-full">
              preview
            </p>

            <div
              className="rounded-xl p-4 flex items-center justify-center transition-all duration-200"
              style={{ background: bg, width: size + 32, height: size + 32 }}
            >
              <canvas ref={canvasRef} />
            </div>

            <div className="flex gap-2 w-full">
              <button
                onClick={downloadSVG}
                className="flex-1 bg-transparent border border-[#333] rounded-lg text-[#f0ede8] font-mono text-[11px] py-2.5 cursor-pointer hover:bg-[#222] hover:border-[#555] active:scale-[0.98] transition-all tracking-widest"
              >
                SVG
              </button>
              <button
                onClick={downloadPNG}
                className="flex-1 bg-[#f0ede8] border border-[#f0ede8] rounded-lg text-[#0e0e0e] font-mono text-[11px] py-2.5 font-medium cursor-pointer hover:bg-[#d8d5d0] active:scale-[0.98] transition-all tracking-widest"
              >
                PNG ↓
              </button>
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
