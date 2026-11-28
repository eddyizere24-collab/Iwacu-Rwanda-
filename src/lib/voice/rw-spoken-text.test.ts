import assert from "node:assert/strict";
import test from "node:test";
import { numberToWords, toSpokenKinyarwanda as say } from "./rw-spoken-text";

test("numbers agree with the noun being counted", () => {
  assert.equal(say("uturere 30"), "uturere mirongo itatu");
  assert.equal(say("uturere 2"), "uturere tubiri");
  assert.equal(say("imirenge 416"), "imirenge magana ane na cumi n'itandatu");
  assert.equal(say("utugari 2148"), "utugari ibihumbi bibiri n'ijana na mirongo ine n'umunani");
  assert.equal(say("imidugudu 14,837"), "imidugudu ibihumbi cumi na bine na magana inani na mirongo itatu n'irindwi");
  assert.equal(say("abantu 5"), "abantu batanu");
  assert.equal(numberToWords(1250), "igihumbi na magana abiri na mirongo itanu");
  assert.equal(numberToWords(2000000), "miliyoni ebyiri");
});

test("phone numbers and emergency codes are read digit by digit, never as millions", () => {
  assert.equal(say("0788123456"), "zeru karindwi umunani umunani rimwe kabiri gatatu kane gatanu gatandatu");
  assert.equal(say("+250 788 123 456").startsWith("kabiri gatanu zeru karindwi"), true);
  assert.equal(say("Polisi: 1 1 2"), "Polisi: rimwe rimwe kabiri");
  assert.equal(say("hamagara 112"), "hamagara rimwe rimwe kabiri");
  assert.doesNotMatch(say("Telefoni ye ni 0252 123 456."), /miliyoni|\d/);
});

test("money, time, percentages, distances and dates", () => {
  assert.equal(say("5,000 RWF"), "amafaranga ibihumbi bitanu");
  assert.equal(say("amafaranga 500 Frw"), "amafaranga magana atanu");
  assert.equal(say("08:00-17:00"), "saa mbiri za mu gitondo kugeza saa kumi n'imwe z'umugoroba");
  assert.equal(say("saa 19:30"), "saa moya n'igice z'ijoro");
  assert.equal(say("saa 2"), "saa mbiri");
  assert.equal(say("50%"), "mirongo itanu ku ijana");
  assert.equal(say("12 km"), "ibirometero cumi na bibiri");
  assert.equal(say("2.5 km"), "ibirometero bibiri n'ibice bitanu");
  assert.equal(say("28/11/2026"), "makumyabiri n'umunani Ugushyingo ibihumbi bibiri na makumyabiri na gatandatu");
});

test("codes, addresses and text without digits are left alone", () => {
  assert.equal(say("Umuhanda RN1 na COVID-19"), "Umuhanda RN1 na COVID-19");
  assert.equal(say("Sura https://iwacu.rw/p/12 cyangwa a1@b.rw"), "Sura https://iwacu.rw/p/12 cyangwa a1@b.rw");
  assert.equal(say("Muraho neza."), "Muraho neza.");
  assert.equal(say("Umubare ni 3."), "Umubare ni gatatu.");
});
