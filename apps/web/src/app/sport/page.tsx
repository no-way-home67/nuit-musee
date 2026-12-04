import Catalogue from "./_components/Catalogue";
import { catalogue } from "./_lib/catalogue";

// Catalogue: only the summary fields of each product are sent to the browser.
export default function SportCataloguePage() {
  return <Catalogue items={catalogue()} />;
}
