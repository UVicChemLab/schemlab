import { describe, expect, it } from "vitest";
import { answersMatch } from "./answer-matching";

describe("answersMatch (Indigo WASM)", () => {
  it("matches identical SMILES strings", async () => {
    expect(await answersMatch("CCO", "CCO")).toBe(true);
  });

  it("matches equivalent molecules written differently (Kekulé vs aromatic)", async () => {
    // catechol — drawn in Ketcher (v3 emits this Kekulé form)…
    expect(
      await answersMatch("C1=CC(O)=C(O)C=C1", "C1C=CC(O)=C(O)C=1"),
    ).toBe(true);
    // …and the aromatic form of the same molecule
    expect(await answersMatch("c1cc(O)c(O)cc1", "C1C=CC(O)=C(O)C=1")).toBe(
      true,
    );
  });

  it("rejects different molecules", async () => {
    expect(await answersMatch("CCO", "CCC")).toBe(false);
    expect(await answersMatch("CCO", "c1ccccc1")).toBe(false);
  });

  it("rejects empty inputs", async () => {
    expect(await answersMatch("", "CCO")).toBe(false);
    expect(await answersMatch("CCO", "  ")).toBe(false);
  });

  it("trims whitespace before comparing", async () => {
    expect(await answersMatch(" CCO ", "CCO")).toBe(true);
  });
});
