import React from 'react';
import styles from './Pickup.module.css';

// BEGIN PICKER
function Picker({ value, onChange }) {
  return (
    <select id="picker" aria-labelledby="title" value={value} onChange={event => onChange(event.target.value)}>
      <option value="A1">A1 · North gate</option>
      <option value="B2">B2 · Ferry hall</option>
      <option value="C3">C3 · South quay</option>
    </select>
  );
}
// END PICKER

export default function Pickup({ value, onChange }) {
  return (
    <section id="panel" className={styles.panel} aria-labelledby="title">
      <h2 id="title">Pickup point</h2>
      <Picker value={value} onChange={onChange} />
      <p id="note">Collect before 18:00</p>
    </section>
  );
}
