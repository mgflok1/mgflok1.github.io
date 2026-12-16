const VAPID_PUBLIC_KEY = "BDh_3Td2pbFwwcVfkFv0zbhwxXkiJNndgqMf3o1TOa-kHIBCBXRKj-TlE9sJaiv1P7_ij9QJoX5TRwEkzLhG2HI";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "Новое сообщение",
    body: "Откройте мессенджер, чтобы прочитать",
    senderID: "",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        payload = { ...payload, ...parsed };
      }
    } catch (_) {
      try {
        const rawText = event.data.text();
        if (rawText) payload.body = rawText;
      } catch (_) {
      }
    }
  }

  const title =
    typeof payload.title === "string" && payload.title.trim().length > 0
      ? payload.title.trim()
      : "Новое сообщение";

  const body =
    typeof payload.body === "string" && payload.body.trim().length > 0
      ? payload.body
      : "Новое сообщение";

  const options = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: {
      senderID: payload.senderID || "",
    },
  };

  event.waitUntil(
    self.registration.showNotification(title, options).catch(() =>
      self.registration.showNotification("Новое сообщение", { body })
    )
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  const padding = "=".repeat((4 - (VAPID_PUBLIC_KEY.length % 4)) % 4);
  const base64 = (VAPID_PUBLIC_KEY + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const key = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) key[i] = raw.charCodeAt(i);

  event.waitUntil(
    self.registration.pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: key })
      .catch(() => {})
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const senderID = event.notification.data?.senderID || "";
  const url = senderID
    ? "/open.html?senderID=" + encodeURIComponent(senderID)
    : "/open.html";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("navigate" in client) {
          return client.navigate(url).then((c) => c?.focus());
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
