// Loaded only by the shared website. Static builds omit this file.
const gps = (() => {
  let current = null;
  async function send(location, token) {
    const result = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: token },
      body: JSON.stringify({ location }),
      keepalive: true,
    });
    if (!result.ok)
      throw Error("Sharing interrupted. Check your connection and trip.");
  }
  function stop(message = "Location sharing stopped") {
    const task = current;
    if (!task) return;
    current = null;
    clearTimeout(task.timer);
    task.pending
      .finally(() => send({ stop: true }, task.token))
      .catch(() => {});
    if (page === "Home" && u) refreshContent();
    if (message) toast(message);
  }
  function start() {
    const trip = context(db, u).t;
    if (current || !privateFleet || trip?.category !== "Regular") return;
    if (!isSecureContext || !navigator.geolocation)
      return toast("Open the secure HTTPS website to share GPS.");
    if (
      !confirm(
        "Share your current phone location with your branch reviewers and the Fleet Manager during this regular trip? Keep this page visible. Stop at any time. Only the latest location is held for up to two minutes.",
      )
    )
      return;
    const task = (current = {
      trip: trip.id,
      token: sessionStorage.token,
      pending: Promise.resolve(),
    });
    refreshContent();
    function locate() {
      if (task !== current) return;
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
          if (current !== task) return;
          const { latitude: lat, longitude: lng, accuracy } = coords;
          try {
            task.pending = send(
              { trip: task.trip, lat, lng, accuracy },
              task.token,
            );
            await task.pending;
            if (current !== task) return;
            task.last = now(db).slice(11);
            const label = $("#gps-status");
            if (label) label.textContent = status();
            task.timer = setTimeout(locate, 15000);
          } catch (e) {
            if (current === task) stop(e.message);
          }
        },
        () => {
          if (current === task)
            stop("Location unavailable. Check phone permission and try again.");
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
      );
    }
    locate();
  }
  function status() {
    return current?.last
      ? "Shared at " + current.last + " NPT · Keep this screen open"
      : "Requesting location…";
  }
  window.addEventListener("pagehide", () => stop(""));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop("");
  });
  return {
    start,
    stop,
    status,
    get active() {
      return !!current;
    },
  };
})();
