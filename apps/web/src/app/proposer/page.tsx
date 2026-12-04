import ProposalForm from '@/components/ProposalForm';

export default function ProposerPage() {
  return (
    <div className="page">
      <h1>Proposer une réussite</h1>
      <p>
        Le musée est ouvert à toutes et tous. Vous avez vu, vous aussi, une invention ou une aventure humaine
        entre 2006 et 2046 qui mérite d&apos;être exposée ? Racontez-la.
      </p>
      <ProposalForm />
    </div>
  );
}
