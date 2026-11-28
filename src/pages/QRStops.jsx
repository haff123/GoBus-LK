import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, Printer, QrCode } from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { STOP_MAP } from '../data/busData';
import { buildPublicStopUrl } from '../utils/qrStopUtils';

export default function QRStops() {
  const { stops } = useBus();
  const [selectedStopId, setSelectedStopId] = useState('kalmunai');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://gobus-lk.vercel.app';
  const stopUrl = buildPublicStopUrl(selectedStopId, origin);
  const stop = STOP_MAP[selectedStopId];

  useEffect(() => {
    if (!stopUrl) return;
    let active = true;
    QRCode.toDataURL(stopUrl, {
      width: 280,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [stopUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(stopUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 print:hidden">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
          Smart QR Bus Stops
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
          QR Bus Stop Generator &amp; Printable Posters
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Generate public QR codes for physical bus stops so passengers can scan
          and view live departures immediately.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Controls */}
        <section className="card-surface space-y-4 p-5 print:hidden">
          <div>
            <label
              htmlFor="qr-stop-select"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Select Bus Stop
            </label>
            <select
              id="qr-stop-select"
              value={selectedStopId}
              onChange={(e) => setSelectedStopId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0F172A]"
            >
              {stops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs break-all text-[#64748B]">
            <strong className="block text-[#0F172A]">Encoded Public URL:</strong>
            {stopUrl}
          </div>

          <div className="flex flex-col gap-2">
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={`gobus-stop-${selectedStopId}.png`}
                className="btn-primary text-xs"
              >
                <Download className="h-4 w-4" />
                Download QR as PNG
              </a>
            )}
            <button type="button" onClick={handleCopy} className="btn-secondary text-xs">
              {copied ? (
                <Check className="h-4 w-4 text-[#16A34A]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? 'Copied Link!' : 'Copy Bus Stop Link'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary text-xs"
            >
              <Printer className="h-4 w-4" />
              Print Poster
            </button>
            <Link
              to={`/stop/${encodeURIComponent(selectedStopId)}`}
              className="btn-secondary text-xs"
            >
              <ExternalLink className="h-4 w-4" />
              Open Stop Page
            </Link>
          </div>
        </section>

        {/* Printable Poster Layout */}
        <section className="card-surface flex flex-col items-center justify-center p-8 text-center">
          <div className="flex items-center gap-3">
            <img
              src="/images/gobus-logo.svg"
              alt="GoBus LK Logo"
              className="h-11 w-11 rounded-xl"
            />
            <span className="text-2xl font-extrabold text-[#0F172A]">
              GoBus <span className="text-[#059669]">LK</span>
            </span>
          </div>

          <h2 className="mt-4 text-3xl font-extrabold text-[#0F172A]">
            {stop?.name} Bus Stop
          </h2>
          <p className="mt-1 text-sm font-semibold text-[#059669]">
            Scan to find your next bus
          </p>

          <div className="my-6 rounded-2xl border-2 border-[#0F172A] bg-white p-4 shadow-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${stop?.name} bus stop`}
                className="h-56 w-56"
              />
            ) : (
              <div className="flex h-56 w-56 items-center justify-center text-xs text-[#64748B]">
                Generating QR...
              </div>
            )}
          </div>

          <p className="text-sm font-extrabold tracking-wide text-[#0F172A]">
            Less Waiting. Smarter Travelling.
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Public stop schedule &amp; live delay updates • No app install required
          </p>
        </section>
      </div>
    </div>
  );
}

