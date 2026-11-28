import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { api, formatPrice } from "../lib/api";
import type { DrugClass, DrugDetail } from "../lib/types";

interface Message {
  id: number;
  role: "assistant" | "user";
  text: string;
}

const WELCOME: Message = {
  id: 0,
  role: "assistant",
  text:
    "مرحباً، أنا مساعد APH الدوائي 👋\nاكتب اسم دواء لأعطيك جرعته وتحذيراته، أو اكتب مثل: «جرعة بنادول للأطفال»، «بدائل أوجمنتين»، «تحذيرات الإيبوبروفين».",
};

const SUGGESTIONS = ["جرعة بنادول للأطفال", "بدائل أوجمنتين", "تحذيرات الإيبوبروفين", "ما هي أدوية السكري؟"];

/** Deterministic on-device assistant built on the real catalog API (no external AI key needed). */
export function Assistant() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [classes, setClasses] = useState<DrugClass[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(1);

  useEffect(() => {
    api.classes().then(setClasses).catch(() => undefined);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function respond(text: string): Promise<string> {
    const q = text.trim();
    if (!q) return "";

    const classHit = classes.find((c) => q.includes(c.name_ar) || q.toLowerCase().includes(c.name_en.toLowerCase()));
    if (classHit && !/جرع|بديل|تحذير/.test(q)) {
      const res = await api.drugs({ class: classHit.code, pageSize: 5 });
      return (
        `أدوية تصنيف «${classHit.name_ar}» في الدليل:\n` +
        res.items.map((d) => `• ${d.brand_name_ar} — ${d.generic_name_ar} (${d.strength})`).join("\n") +
        `\n\nاضغط على التصنيف من الرئيسية لعرض الكل (${res.total} دواء).`
      );
    }

    // Try a direct drug lookup on the most meaningful token(s)
    const cleaned = q
      .replace(/جرعة|جرعات|بدائل|بديل|تحذيرات|تحذير|موانع|آثار|جانبية|عن|ما|هي|هو|دواء|الدواء|كيف|كم|استخدام|استعمال/g, " ")
      .replace(/[؟?.,!:؛]/g, " ")
      .trim();
    const tokens = cleaned.split(/\s+/).filter((t) => t.length >= 3);
    let drug: DrugDetail | null = null;
    for (const token of tokens.length ? tokens : [q]) {
      const res = await api.drugs({ q: token, pageSize: 3 });
      if (res.items.length === 1) {
        drug = await api.drug(res.items[0].slug);
        break;
      }
    }

    if (!drug) return "";

    if (/بدائل|بديل/.test(q)) {
      const alts = await api.drugs({ q: drug.generic_name_en, pageSize: 6 });
      const others = alts.items.filter((d) => d.slug !== drug!.slug);
      if (!others.length) {
        return `${drug.brand_name_ar} (${drug.generic_name_ar}) لا يوجد له بديل آخر مسجّل حالياً في الدليل بنفس المادة الفعالة.`;
      }
      return (
        `بدائل ${drug.brand_name_ar} — نفس المادة الفعالة (${drug.generic_name_ar}):\n` +
        others.map((d) => `• ${d.brand_name_ar} (${d.brand_name_en}) — ${d.strength} — ${formatPrice(d.price_yer)}`).join("\n") +
        "\n\nملاحظة: قد تختلف الجرعة بين الشركات المصنّعة، راجع الصيدلي."
      );
    }

    if (/جرع/.test(q)) {
      return (
        `جرعات ${drug.brand_name_ar} (${drug.generic_name_ar} ${drug.strength}):\n` +
        drug.dosage_ar.map((d) => `• ${d.group}: ${d.text}`).join("\n") +
        "\n\nلا تتجاوز الجرعة اليومية القصوى، واستشر الطبيب لأي حالة خاصة."
      );
    }

    if (/تحذير|موانع|آثار|جانبية/.test(q)) {
      return (
        `تحذيرات ${drug.brand_name_ar}:\n` +
        `• موانع الاستخدام: ${drug.contraindications_ar.join("، ") || "—"}\n` +
        `• آثار جانبية: ${drug.side_effects_ar.join("، ") || "—"}\n` +
        (drug.warnings_ar ? `• تنبيه: ${drug.warnings_ar}` : "")
      );
    }

    return (
      `${drug.brand_name_ar} — ${drug.brand_name_en}\n` +
      `المادة الفعالة: ${drug.generic_name_ar}\n` +
      `التركيز/الشكل: ${drug.strength} — ${drug.form}\n` +
      `السعر التقريبي: ${formatPrice(drug.price_yer)} — ${drug.rx ? "بوصفة طبية" : "بدون وصفة"}\n\n` +
      `${drug.short_ar}\n` +
      `الدواعي: ${drug.indications_ar.slice(0, 3).join("، ")}.\n` +
      (drug.dosage_ar[0] ? `\nالجرعة (${drug.dosage_ar[0].group}): ${drug.dosage_ar[0].text}` : "")
    );
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setMessages((prev) => [...prev, { id: idRef.current++, role: "user", text: q }]);
    setBusy(true);
    try {
      const answer = await respond(q);
      setMessages((prev) => [
        ...prev,
        {
          id: idRef.current++,
          role: "assistant",
          text:
            answer ||
            "لم أجد دواءً مطابقاً في الدليل. جرّب اسم الدواء التجاري (مثل: بنادول) أو المادة الفعالة (مثل: باراسيتامول).",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: idRef.current++, role: "assistant", text: "تعذر الوصول إلى الكتالوج حالياً. تحقق من الاتصال ثم أعد المحاولة." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="ai-hero">
        <h2>
          <Sparkles size={20} />
          مساعد APH الدوائي
        </h2>
        <p>يعمل مباشرة على بيانات دليل الأدوية — بدون مفاتيح خارجية.</p>
        <div className="suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => void send(s)}>
              {s}
            </button>
          ))}
        </div>
      </section>

      <div className="chat" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`msg${m.role === "user" ? " me" : ""}`}>
            <span className="av">{m.role === "user" ? <User size={15} /> : <Bot size={15} />}</span>
            <div className="bubble">{m.text}</div>
          </div>
        ))}
        {busy && (
          <div className="msg">
            <span className="av">
              <Bot size={15} />
            </span>
            <div className="bubble typing">
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اكتب سؤالك عن أي دواء…"
          aria-label="رسالتك للمساعد"
        />
        <button type="submit" className="chat-send" aria-label="إرسال" disabled={busy || !input.trim()}>
          <Send size={19} style={{ transform: "scaleX(-1)" }} />
        </button>
      </form>

      <p className="small muted" style={{ marginTop: 10 }}>
        المساعد أداة تعليمية ولا يقدّم تشخيصاً أو وصفة. في حالات الطوارئ توجه فوراً إلى أقرب مستشفى.
      </p>
    </>
  );
}
