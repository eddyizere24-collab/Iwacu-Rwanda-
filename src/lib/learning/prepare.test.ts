import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { prepareContribution } from "./prepare";

describe("opt-in learning: what may be kept", () => {
  it("keeps an ordinary question as it was said", () => {
    assert.equal(prepareContribution("Umurenge wa Kimironko uri he?"), "Umurenge wa Kimironko uri he?");
    assert.equal(prepareContribution("Nshaka kumenya aho district office iri"), "Nshaka kumenya aho district office iri");
    assert.equal(prepareContribution("Indangamuntu bayisaba he?"), "Indangamuntu bayisaba he?");
  });

  it("masks phone numbers, IDs, emails and coordinates", () => {
    assert.equal(prepareContribution("Mpamagarire kuri 0788 12 34 56 nonaha"), "Mpamagarire kuri [nimero] nonaha");
    assert.equal(prepareContribution("Ohereza kuri jean@example.com iyo raporo"), "Ohereza kuri [imeyili] iyo raporo");
    assert.equal(prepareContribution("Indangamuntu yanjye 1 1990 8 0012345 6 yaratakaye"), "Indangamuntu yanjye [nimero] yaratakaye");
    assert.equal(prepareContribution("Ndi hano -1.94412, 30.06193 mumfashe"), "Ndi hano [ahantu], [ahantu] mumfashe");
  });

  it("does not keep names, sensitive matters or numbers spoken as words", () => {
    for (const text of [
      "Nitwa Mukamana ntuye i Remera",
      "My name is John and I live here",
      "Bankubise nakura he ubufasha",
      "Ndarwaye cyane nakwivuza he",
      "Where can I report abuse today",
      "Je suis enceinte, où aller maintenant",
      "Hamagara zeru karindwi umunani umunani kabiri",
    ]) assert.equal(prepareContribution(text), null, text);
  });

  it("does not keep fragments or text that is mostly a number", () => {
    assert.equal(prepareContribution("yego"), null);
    assert.equal(prepareContribution("0788 123 456 0788 123 457"), null);
  });
});
