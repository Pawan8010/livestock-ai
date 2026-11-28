import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Send } from "lucide-react";
import AppShell from "../components/layout/AppShell";
import PageHeader from "../components/layout/PageHeader";
import { useLanguage } from "../context/LanguageContext";
import { voiceQuery } from "../services/api";
import { formatBreed } from "../utils/helpers";
import { Alert, Badge, Button, Card, Input, Spinner } from "../components/ui";

const nowTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const CLINIC_COPY = {
  en: {
    eyebrow: "Advisory",
    title: "AI livestock clinic",
    subtitle: "Husbandry guidance grounded in the 84-breed Indian veterinary table. Not a substitute for a veterinarian.",
    urgentAlert:
      "For anything urgent — an animal off feed, down, or bleeding — call a vet. This assistant gives general breed and husbandry guidance only.",
    greeting:
      "I can help with milk yield, feed, disease risk and breed care across all 84 Indian cattle & buffalo breeds. Ask a question, or pick one below.",
    placeholder: "Ask about diet, symptoms, breed care, milk yield…",
    send: "Send",
    thinking: "Thinking…",
    contextLabel: "Active scan context",
    starters: [
      "What feed suits a Murrah buffalo?",
      "What is the daily milk yield and care for Gir cattle?",
      "Which breed handles hot, dry climates best?",
      "What should I check if a cow looks off-colour?",
      "How long is a Kankrej lactation?",
    ],
  },
  hi: {
    eyebrow: "परामर्श",
    title: "AI पशुधन क्लिनिक",
    subtitle: "84 भारतीय गाय और भैंस नस्लों के डेटाबेस पर आधारित पशुपालन एवं स्वास्थ्य मार्गदर्शन।",
    urgentAlert:
      "किसी भी आपात स्थिति में — यदि पशु चारा न खा रहा हो, गिर गया हो या रक्तस्राव हो — तुरंत पशु चिकित्सक को बुलाएं। यह सहायक सामान्य नस्ल और देखभाल मार्गदर्शन देता है।",
    greeting:
      "मैं सभी 84 भारतीय गाय और भैंस की नस्लों के दूध उत्पादन, आहार, रोग जोखिम और देखभाल में मदद कर सकता हूँ। नीचे कोई प्रश्न चुनें या अपना प्रश्न लिखें।",
    placeholder: "आहार, लक्षण, नस्ल देखभाल या दूध उत्पादन के बारे में पूछें…",
    send: "भेजें",
    thinking: "सोच रहा है…",
    contextLabel: "सक्रिय नस्ल संदर्भ",
    starters: [
      "मुर्रा भैंस के लिए कौन सा चारा उपयुक्त है?",
      "गिर गाय का दैनिक दूध उत्पादन और देखभाल क्या है?",
      "गर्म और शुष्क जलवायु के लिए कौन सी नस्ल सबसे अच्छी है?",
      "गाय या भैंस सुस्त/बीमार दिखने पर क्या जांचना चाहिए?",
      "कांकरेज गाय का दुग्धकाल (ब्यात) कितने दिनों का होता है?",
    ],
  },
  mr: {
    eyebrow: "सल्लागार",
    title: "AI पशुधन क्लिनिक",
    subtitle: "८४ भारतीय गाय आणि म्हशींच्या जातींच्या माहितीवर आधारित पशुपालन व आरोग्य मार्गदर्शन.",
    urgentAlert:
      "कोणत्याही तातडीच्या परिस्थितीत — जनावर चारा खात नसल्यास, खाली पडल्यास किंवा रक्तस्राव होत असल्यास — तात्काळ पशुवैद्यकांना बोलवा. हा सहाय्यक सामान्य जात आणि पशुपालन मार्गदर्शन देतो.",
    greeting:
      "मी सर्व ८४ भारतीय गाय आणि म्हशींच्या जातींचे दूध उत्पादन, चारा/आहार, आजार आणि काळजी याबद्दल मदत करू शकतो. खालीलपैकी एक प्रश्न निवडा किंवा तुमचा प्रश्न विचारा.",
    placeholder: "आहार, लक्षणे, जातीची काळजी किंवा दूध उत्पादनाबद्दल विचारा…",
    send: "पाठवा",
    thinking: "विचार करत आहे…",
    contextLabel: "सक्रिय जात संदर्भ",
    starters: [
      "मुर्रा म्हशीसाठी कोणता चारा आणि आहार योग्य आहे?",
      "गिर गाईचे दररोजचे दूध उत्पादन आणि काळजी कशी घ्यावी?",
      "उष्ण आणि कोरड्या हवामानासाठी कोणती जात सर्वोत्तम आहे?",
      "गाय किंवा म्हैस आजारी/निस्तेज दिसल्यास काय तपासावे?",
      "कांकरेज गाईचा विण्याचा (दूध देण्याचा) काळ किती दिवसांचा असतो?",
    ],
  },
};

export default function AIClinic() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const activeBreed = location.state?.breed || null;
  const copy = CLINIC_COPY[language] || CLINIC_COPY.en;

  const [messages, setMessages] = useState(() => [
    {
      role: "bot",
      isGreeting: true,
      content: (CLINIC_COPY[language] || CLINIC_COPY.en).greeting,
      time: nowTime(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const logRef = useRef(null);

  // Keep the greeting message synchronized when the user switches EN / हिं / मर
  useEffect(() => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.isGreeting ? { ...msg, content: (CLINIC_COPY[language] || CLINIC_COPY.en).greeting } : msg
      )
    );
  }, [language]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  const sendQuestion = async (question) => {
    const text = question.trim();
    if (!text || isTyping) return;

    setMessages((prev) => [...prev, { role: "user", content: text, time: nowTime() }]);
    setInput("");
    setIsTyping(true);

    try {
      const history = messages.slice(-10).map((message) => ({
        role: message.role === "bot" ? "assistant" : "user",
        content: message.content,
      }));

      const data = await voiceQuery({
        text,
        language: language || "en",
        breed: activeBreed,
        history,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content:
            data.response ||
            "I could not find an answer for that. Try asking about breed, feed, milk or health.",
          time: nowTime(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content: "I cannot reach the clinic service. Check that the backend is running.",
          time: nowTime(),
          failed: true,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <AppShell title={t("clinic")}>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
      />

      <div className="stack stack--4">
        <div className="row row--between row--wrap">
          <Alert tone="info">{copy.urgentAlert}</Alert>
        </div>

        {activeBreed && (
          <div className="row">
            <Badge tone="brand" dot>
              {copy.contextLabel}: {formatBreed(activeBreed)}
            </Badge>
          </div>
        )}

        <Card>
          <div className="chat">
            <div ref={logRef} className="chat__log">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`msg ${message.role === "user" ? "msg--user" : ""}`.trim()}
                >
                  <div className="msg__bubble">
                    {message.content}
                    <div
                      className="text-xs"
                      style={{ marginTop: "var(--space-2)", opacity: 0.6 }}
                    >
                      {message.time}
                    </div>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="msg">
                  <div className="msg__bubble row">
                    <Spinner size="sm" label={copy.thinking} />
                    <span className="text-sm text-muted">{copy.thinking}</span>
                  </div>
                </div>
              )}

              <div className="row row--wrap" style={{ marginTop: "var(--space-2)" }}>
                {copy.starters.map((question) => (
                  <Button
                    key={question}
                    variant="secondary"
                    size="sm"
                    disabled={isTyping}
                    onClick={() => sendQuestion(question)}
                  >
                    {question}
                  </Button>
                ))}
              </div>
            </div>

            <form
              className="chat__composer"
              onSubmit={(event) => {
                event.preventDefault();
                sendQuestion(input);
              }}
            >
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={copy.placeholder}
                aria-label="Ask the clinic"
              />
              <Button
                type="submit"
                variant="primary"
                icon={Send}
                disabled={!input.trim() || isTyping}
              >
                {copy.send}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

