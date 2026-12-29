import { useEffect, useRef } from 'react';
import { useI18n } from './i18n.jsx';

export default function SignaturePad({ value, onChange, label }) {
  const { n } = useI18n();
  const canvasRef = useRef(null);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#16382a';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (value) {
      const image = new Image();
      image.onload = () => ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.src = value;
    }
  }, []);

  function point(event) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const source = event.touches ? event.touches[0] : event;
    return {
      x: (source.clientX - rect.left) * (canvas.width / rect.width),
      y: (source.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function start(event) {
    event.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const next = point(event);
    drawing.current = true;
    ctx.beginPath();
    ctx.moveTo(next.x, next.y);
  }

  function move(event) {
    if (!drawing.current) return;
    event.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const next = point(event);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(canvasRef.current.toDataURL('image/png'));
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    onChange('');
  }

  return (
    <div className="signature-pad">
      <div className="between">
        <span className="muted small">{label || n('التوقيع', 'Signature')} *</span>
        <button type="button" className="btn secondary" onClick={clear}>{n('مسح التوقيع', 'Clear signature')}</button>
      </div>
      <canvas
        ref={canvasRef}
        width={640}
        height={180}
        onMouseDown={start}
        onMouseMove={move}
        onMouseUp={end}
        onMouseLeave={end}
        onTouchStart={start}
        onTouchMove={move}
        onTouchEnd={end}
      />
      <p className="hint">{n('وقّع داخل المربع باستخدام الفأرة أو الإصبع.', 'Sign inside the box with a mouse or finger.')}</p>
    </div>
  );
}
