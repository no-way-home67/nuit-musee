'use client';

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Status = 'idle' | 'sending' | 'sent' | 'error';

export default function ProposalForm() {
  const [status, setStatus] = useState<Status>('idle');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus('sending');

    const res = await fetch(`${API_URL}/proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: data.get('title'),
        year: Number(data.get('year')),
        description: data.get('description'),
      }),
    }).catch(() => null);

    if (res?.ok) {
      form.reset();
      setStatus('sent');
    } else {
      setStatus('error');
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        <label htmlFor="title">Nom de la réussite</label>
        <input id="title" name="title" required maxLength={120} />
      </p>
      <p>
        <label htmlFor="year">Année</label>
        <input id="year" name="year" type="number" required min={2006} max={2046} />
      </p>
      <p>
        <label htmlFor="description">Pourquoi mérite-t-elle sa place au musée ?</label>
        <textarea id="description" name="description" required maxLength={1000} rows={5} />
      </p>
      <button type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Envoi...' : 'Proposer'}
      </button>
      <p role="status">
        {status === 'sent' && 'Merci ! Votre proposition a été transmise aux conservateurs.'}
        {status === 'error' && 'Envoi impossible. Vérifiez les champs et réessayez.'}
      </p>
    </form>
  );
}
