import React, { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './host.css';

const Pickup = lazy(() => import('./Pickup.jsx'));

function Depot() {
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState({ point: 'A1', changes: 0 });
  const [parcels, setParcels] = useState(0);

  function changePoint(point) {
    setOrder(current => current.point === point ? current : {
      point, changes: current.changes + 1
    });
  }

  return (
    <div className="depot">
      <header>
        <svg viewBox="0 0 40 40" width="40" height="40" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 18V9h16v9M20 9V4h6M16 13h8M20 16v12"/>
          <path d="M11 29 6 21l14-5 14 5-5 8M4 32q4 4 8 0t8 0 8 0 8 0"/>
        </svg>
        <h1>Harbor pickup</h1>
        <span>Pier 7</span>
      </header>
      <dl>
        <div><dt>Point</dt><dd id="current">{order.point}</dd></div>
        <div><dt>Changes</dt><dd id="changes">{order.changes}</dd></div>
        <div><dt>Parcels</dt><dd id="other">{parcels}</dd></div>
      </dl>
      <div className="actions">
        <button type="button" id="toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Close picker' : 'Change point'}
        </button>
        <button type="button" id="neighbor" className="rui-btn" onClick={() => setParcels(n => n + 1)}>
          Add parcel
        </button>
      </div>
      {open && (
        <Suspense fallback={<p role="status">Loading pickup points…</p>}>
          <Pickup value={order.point} onChange={changePoint} />
        </Suspense>
      )}
    </div>
  );
}

createRoot(document.getElementById('harbor')).render(
  <React.StrictMode><Depot /></React.StrictMode>
);
