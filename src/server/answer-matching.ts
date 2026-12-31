/**
 * Answer comparison for practice questions.
 *
 * Answers are SMILES strings authored by instructors. String equality alone is
 * too strict: equivalent drawings can serialize differently (Kekulé vs
 * aromatic, ring-closure ordering, etc.), so we compare the InChIKey - a
 * canonical hash computed from the molecular structure - and fall back to a
 * trimmed string match if Indigo cannot process either side.
 */
import factory from "indigo-ketcher";

type IndigoModule = {
  convert: (
    struct: string,
    format: string,
    options: unknown,
  ) => string;
  MapStringString: new () => unknown;
};

let modulePromise: Promise<IndigoModule | null> | null = null;

async function getIndigo(): Promise<IndigoModule | null> {
  modulePromise ??= (factory as unknown as () => Promise<IndigoModule>)()
    .then((mod) => mod)
    .catch((e): IndigoModule | null => {
      console.error("Failed to initialize Indigo WASM:", e);
      return null;
    });
  return modulePromise;
}

function inchiKey(indigo: IndigoModule, smiles: string): string | null {
  try {
    const key = indigo.convert(smiles, "inchi-key", new indigo.MapStringString());
    return String(key).trim() || null;
  } catch {
    return null;
  }
}

export async function answersMatch(
  submitted: string,
  stored: string,
): Promise<boolean> {
  const submittedTrimmed = submitted.trim();
  const storedTrimmed = stored.trim();
  if (!submittedTrimmed || !storedTrimmed) return false;
  if (submittedTrimmed === storedTrimmed) return true;

  const indigo = await getIndigo();
  if (!indigo) return false;

  const submittedKey = inchiKey(indigo, submittedTrimmed);
  const storedKey = inchiKey(indigo, storedTrimmed);
  if (submittedKey && storedKey) return submittedKey === storedKey;

  return false;
}
