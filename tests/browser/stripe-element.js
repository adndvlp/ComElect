// Browser-level stand-in for the Stripe-hosted Payment Element. No card data is collected.
window.Stripe = function Stripe() {
  return {
    createToken() { throw new Error("This fixture uses confirmPayment."); },
    createPaymentMethod() { throw new Error("This fixture uses confirmPayment."); },
    confirmCardPayment() { throw new Error("This fixture uses confirmPayment."); },
    _registerWrapper() {},
    registerAppInfo() {},
    elements({ clientSecret }) {
      const elements = {
        clientSecret,
        outcome: "succeeded",
        update() {},
        create() {
          let field;
          const listeners = new Map();
          return {
            on(event, listener) { listeners.set(event, listener); },
            off(event) { listeners.delete(event); },
            mount(container) {
              field = document.createElement("select");
              field.setAttribute("aria-label", "Test card outcome");
              for (const [value, label] of [
                ["succeeded", "Approved test card"], ["declined", "Declined test card"],
                ["processing", "Pending test card"], ["requires_action", "Card requires authentication"],
                ["lost", "Approved with lost response"],
              ]) field.add(new Option(label, value));
              field.addEventListener("change", () => { elements.outcome = field.value; });
              container.append(field);
              listeners.get("ready")?.();
            },
            destroy() { field?.remove(); },
          };
        },
      };
      return elements;
    },
    async confirmPayment({ elements }) {
      const { clientSecret, outcome } = elements;
      const paymentId = clientSecret.split("_secret_")[0];
      const response = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentId}/confirm`, {
        method: "POST",
        body: new URLSearchParams({ client_secret: clientSecret, outcome }),
      });
      return response.json();
    },
  };
};
