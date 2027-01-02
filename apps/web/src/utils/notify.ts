/** On an iPhone, only the app on the Home Screen can show notifications. */
export const canNotify = () => "Notification" in window && "serviceWorker" in navigator;

/** Call this right after a tap, because the iPhone asks for permission only then. */
export const notify = async (title: string, body: string): Promise<"shown" | "denied"> => {
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.ready;
  await worker.showNotification(title, { body, icon: "/icon-192.png" });
  return "shown";
};
