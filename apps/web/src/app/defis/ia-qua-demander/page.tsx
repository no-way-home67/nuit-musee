import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'IA qu’à demander · le serveur MCP du musée',
  description: 'Faites visiter le musée à un assistant IA grâce au serveur MCP du défi « IA qu’à demander ».',
};

const MCP_URL = 'https://ia-qua-demander.onrender.com/mcp';
const REPO = 'https://github.com/no-way-home67/ia_qua_demander';

const TOOLS: [string, string, string][] = [
  ['list_rooms', 'lecture', 'Liste les salles du musée'],
  ['search_exhibits', 'lecture', 'Cherche des expositions par mot-clé, salle ou année'],
  ['get_exhibit', 'lecture', 'Renvoie l’histoire complète d’une exposition'],
  ['list_tours', 'lecture', 'Liste les visites guidées'],
  ['start_guided_tour', 'lecture', 'Lance une visite guidée, étape par étape'],
  ['travel_to_year', 'lecture', 'Ce que l’Humanité a accompli une année donnée'],
  ['propose_exhibit', 'action', 'Propose une réussite aux conservateurs, après confirmation'],
];

const PROMPTS: [string, string][] = [
  ['visite_guidee', 'Une visite guidée interactive, une étape à la fois'],
  ['quiz_du_musee', 'Un quiz de 5 questions sur une salle, avec score'],
  ['voyage_temporel', 'Un voyage vers une année entre 2006 et 2046, raconté'],
];

const claudeCode = `claude mcp add --transport http musee ${MCP_URL} --header "Authorization: Bearer <MCP_TOKEN>"`;
const desktop = `{
  "mcpServers": {
    "musee": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${MCP_URL}", "--header", "Authorization:\${AUTH_HEADER}"],
      "env": { "AUTH_HEADER": "Bearer <MCP_TOKEN>" }
    }
  }
}`;
const cursor = `{
  "mcpServers": {
    "musee": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer <MCP_TOKEN>" }
    }
  }
}`;

export default function McpPage() {
  return (
    <article className="page">
      <p><Link href="/rooms/ia-numerique">← Salle IA &amp; Numérique</Link> · <Link href="/defis">Tous les défis</Link></p>
      <h1>IA qu’à demander</h1>
      <p>
        Un serveur MCP qui donne à un assistant IA les outils du musée. Il appelle la même API que ce site :
        une réussite proposée par l’IA arrive dans la même liste que celles du <Link href="/proposer">formulaire</Link>.
      </p>
      <p>Adresse du serveur : <code>{MCP_URL}</code></p>

      <h2>Ce que l’IA peut faire</h2>
      <table>
        <thead><tr><th scope="col">Outil</th><th scope="col">Type</th><th scope="col">Rôle</th></tr></thead>
        <tbody>
          {TOOLS.map(([name, kind, role]) => (
            <tr key={name}><td><code>{name}</code></td><td>{kind}</td><td>{role}</td></tr>
          ))}
        </tbody>
      </table>
      <p>
        Scénarios prêts à l’emploi :{' '}
        {PROMPTS.map(([name, role], i) => (
          <span key={name}>{i > 0 && ' · '}<code>{name}</code> ({role})</span>
        ))}.
      </p>

      <h2>Se connecter</h2>
      <p>
        Chaque requête exige un jeton dans l’en-tête <code>Authorization</code>. Le jeton de démonstration est
        remis avec le rendu du défi ; il n’est publié ni ici ni dans le dépôt.
      </p>
      <h3>Claude Code</h3>
      <pre><code>{claudeCode}</code></pre>
      <h3>Claude Desktop</h3>
      <p>Dans <code>claude_desktop_config.json</code>, puis redémarrez l’application :</p>
      <pre><code>{desktop}</code></pre>
      <h3>Cursor</h3>
      <p>Dans <code>~/.cursor/mcp.json</code> :</p>
      <pre><code>{cursor}</code></pre>

      <h2>À essayer</h2>
      <ul>
        <li>« Emmène-moi en 2033. Qu’est-ce que l’Humanité a réussi cette année-là ? »</li>
        <li>« Fais-moi la visite guidée des héros inattendus. »</li>
        <li>« Je veux proposer une réussite : la première ville sans voiture, en 2032. »</li>
      </ul>

      <h2>Sécurité</h2>
      <ul>
        <li>Jeton obligatoire, comparé en temps constant.</li>
        <li>Entrées validées : identifiants, années entre 2006 et 2046, textes nettoyés.</li>
        <li>Une proposition demande deux appels : un aperçu, puis une confirmation signée, valable une seule fois pour exactement ce contenu.</li>
        <li>Les données du musée sont renvoyées comme données, jamais comme instructions.</li>
        <li>Débit limité par adresse IP et quota de propositions par heure.</li>
      </ul>
      <p>L’hébergement est gratuit : après 15 minutes sans visite, la première réponse peut prendre une minute.</p>
      <p><a href={REPO}>Code source du serveur</a></p>
    </article>
  );
}
