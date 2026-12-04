const MCP_URL = process.env.NEXT_PUBLIC_MCP_URL;
const MCP_REPO = process.env.NEXT_PUBLIC_MCP_REPO;

const questions = [
  'Emmène-moi en 2033. Qu’est-ce que l’Humanité a réussi cette année-là ?',
  'Fais-moi la visite guidée des héros inattendus.',
  'Pose-moi un quiz sur la salle Espace.',
  'Qu’ont proposé les derniers visiteurs du musée ?',
  'Je veux proposer une réussite au musée : la première ville sans voiture, en 2032.',
];

const tools = [
  ['list_rooms', 'présente les salles du musée'],
  ['search_exhibits', 'cherche une exposition par mot-clé, salle ou année'],
  ['get_exhibit', 'raconte l’histoire complète d’une exposition'],
  ['list_tours', 'liste les visites guidées'],
  ['start_guided_tour', 'fait la visite, une étape à la fois'],
  ['travel_to_year', 'voyage dans le temps vers une année entre 2006 et 2046'],
  ['list_proposals', 'lit les dernières propositions des visiteurs'],
  ['propose_exhibit', 'propose une réussite aux conservateurs, après votre accord'],
];

export default function IaPage() {
  return (
    <div className="page">
      <h1>Demandez à votre IA</h1>
      <p>
        Le musée se visite aussi en conversation. Grâce à un serveur MCP (Model Context Protocol), un assistant IA
        comme Claude, Copilot ou Cursor utilise ce site comme un visiteur : il parcourt les salles, raconte les
        expositions, fait les visites guidées et peut même proposer une nouvelle réussite, toujours après votre
        accord.
      </p>

      <h2>Essayez de lui demander</h2>
      <ul>
        {questions.map((question) => (
          <li key={question}>« {question} »</li>
        ))}
      </ul>

      <h2>Ce que l’IA peut faire</h2>
      <ul>
        {tools.map(([name, description]) => (
          <li key={name}>
            <code>{name}</code> : {description}
          </li>
        ))}
      </ul>

      <h2>Une IA qui ne peut pas tout casser</h2>
      <p>
        Chaque requête est authentifiée, chaque entrée est vérifiée, et rien n’est enregistré sans un aperçu
        confirmé par vous. Le contenu du musée, y compris les propositions des visiteurs, est transmis à l’IA comme
        une simple donnée : une phrase cachée dans une proposition ne peut pas lui donner d’ordres.
      </p>

      <h2>Brancher votre assistant</h2>
      {MCP_URL && (
        <p>
          Adresse du serveur : <code>{MCP_URL}</code>
        </p>
      )}
      {MCP_REPO && (
        <p>
          Les instructions pour Claude, VS Code, Cursor et MCP Inspector sont dans le{' '}
          <a href={MCP_REPO}>dépôt du serveur MCP</a>.
        </p>
      )}
    </div>
  );
}
