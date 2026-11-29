/** Browser side of opt-in learning. Nothing is sent unless the visitor switched it on. */
const CONSENT_KEY = "iwacu-learning-consent";
const TOKEN_KEY = "iwacu-learning-token";

function read(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

export function hasLearningConsent(): boolean {
  return read(CONSENT_KEY) === "1";
}

export function setLearningConsent(agreed: boolean): boolean {
  try {
    if (agreed) {
      if (!window.localStorage.getItem(TOKEN_KEY)) {
        const bytes = window.crypto.getRandomValues(new Uint8Array(24));
        window.localStorage.setItem(TOKEN_KEY, Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""));
      }
      window.localStorage.setItem(CONSENT_KEY, "1");
    } else {
      window.localStorage.removeItem(CONSENT_KEY);
    }
    return agreed;
  } catch {
    return false;
  }
}

export function contributeQuestion(question: string, language: "rw" | "en" | "fr"): void {
  const token = read(TOKEN_KEY);
  if (!hasLearningConsent() || !token) return;
  void fetch("/api/learning", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ consent: true, question, language, token }),
  }).catch(() => undefined);
}

export async function deleteMyContributions(): Promise<boolean> {
  const token = read(TOKEN_KEY);
  setLearningConsent(false);
  if (!token) return true;
  try {
    const response = await fetch("/api/learning", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ token }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
