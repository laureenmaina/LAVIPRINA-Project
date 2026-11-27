import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AnimalSelect,
  animalLabel,
  FarmTable,
  Field,
  Notice,
  PageHeading,
  today,
} from "../components/FarmCommon";
import { useFarm } from "../context/FarmContext";

export default function Feeds() {
  const { animals, request } = useFarm();
  const [records, setRecords] = useState([]);
  const [recordDate, setRecordDate] = useState(today());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setRecords(await request("/feed-intake"));
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const dailyTotals = useMemo(() => {
    const totals = new Map(animals.map((animal) => [
      Number(animal.id),
      { quantity: 0, entries: 0 },
    ]));
    records.forEach((record) => {
      if (record.record_date !== recordDate) return;
      const total = totals.get(Number(record.animal_id));
      if (!total) return;
      total.quantity += Number(record.quantity_kg);
      total.entries += 1;
    });
    return animals.map((animal) => ({
      animal,
      ...totals.get(Number(animal.id)),
    }));
  }, [animals, recordDate, records]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    values.animal_id = Number(values.animal_id);
    values.quantity_kg = Number(values.quantity_kg);
    setNotice("");
    setActionError("");
    setSaving(true);
    try {
      await request("/feed-intake", { method: "POST", body: values });
      form.reset();
      form.elements.record_date.value = today();
      await loadRecords();
      setNotice("Feed consumption recorded.");
    } catch (error) {
      setActionError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeRecord(id) {
    if (!window.confirm("Delete this feed intake record?")) return;
    setActionError("");
    try {
      await request(`/feed-intake/${id}`, { method: "DELETE" });
      setRecords((current) => current.filter((record) => record.id !== id));
    } catch (error) {
      setActionError(error.message);
    }
  }

  return (
    <div className="page-content">
      <PageHeading
        title="Feed Intake Records"
        description="Record and review the amount of feed consumed by each animal."
      />
      {loadError && <Notice error>{loadError}</Notice>}
      {actionError && <Notice error>{actionError}</Notice>}
      {notice && <Notice>{notice}</Notice>}

      <section className="content-section">
        <div className="section-heading">
          <h2>Daily consumption by animal</h2>
          <Field label="Date">
            <input
              type="date"
              value={recordDate}
              onChange={(event) => setRecordDate(event.target.value)}
            />
          </Field>
        </div>
        <FarmTable
          columns={["Animal", "Total consumed (kg)", "Feed records"]}
          emptyMessage="Add animals from the Dashboard to track their consumption."
          rows={dailyTotals.map(({ animal, quantity, entries }) => (
            <tr key={animal.id}>
              <td>{animalLabel(animals, animal.id)}</td>
              <td>{quantity.toFixed(3)}</td>
              <td>{entries}</td>
            </tr>
          ))}
        />
      </section>

      <form className="farm-form" onSubmit={submit}>
        <h2>Record animal consumption</h2>
        {!animals.length && (
          <Notice error>Add animals from the Dashboard before recording feed consumption.</Notice>
        )}
        <div className="form-grid">
          <AnimalSelect animals={animals} />
          <Field label="Date">
            <input type="date" name="record_date" defaultValue={today()} required />
          </Field>
          <Field label="Feed type/name">
            <input name="feed_type" maxLength="100" placeholder="e.g. Dairy meal" required />
          </Field>
          <Field label="Amount consumed (kg)">
            <input
              type="number"
              name="quantity_kg"
              min="0.001"
              max="999999999.999"
              step="0.001"
              required
            />
          </Field>
          <Field label="Notes">
            <input name="notes" placeholder="Optional notes" />
          </Field>
        </div>
        <button className="button primary" disabled={saving || !animals.length}>
          {saving ? "Saving…" : "Record consumption"}
        </button>
      </form>

      <section className="content-section">
        <h2>Consumption history</h2>
        {loading && <Notice>Loading feed intake records…</Notice>}
        <FarmTable
          columns={["Date", "Animal", "Feed", "Consumed (kg)", "Notes", "Actions"]}
          emptyMessage="No feed intake records yet."
          rows={records.map((record) => (
            <tr key={record.id}>
              <td>{record.record_date}</td>
              <td>{animalLabel(animals, record.animal_id)}</td>
              <td>{record.feed_type}</td>
              <td>{Number(record.quantity_kg).toFixed(3)}</td>
              <td>{record.notes || "—"}</td>
              <td>
                <button
                  className="button danger small"
                  onClick={() => removeRecord(record.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        />
      </section>
    </div>
  );
}
