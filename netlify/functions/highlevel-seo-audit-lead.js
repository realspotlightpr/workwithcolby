// Old cached pages must never forward submissions to the retired provider.
exports.handler = async () => ({
  statusCode: 410,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify({ error: "This form has moved. Reopen this page to use the current form." }),
});
