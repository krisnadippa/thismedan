export async function sendWablasMessage(phone: string, message: string) {
  const wablasDomain = process.env.WABLAS_DOMAIN?.replace(/\/+$/, "");
  const wablasToken = process.env.WABLAS_TOKEN;
  const wablasSecret = process.env.WABLAS_SECRET_KEY;

  if (!wablasDomain || !wablasToken) {
    return { status: false, message: "Wablas belum dikonfigurasi" };
  }

  const authHeader = wablasSecret
    ? `${wablasToken}.${wablasSecret}`
    : wablasToken;

  const normalizedPhone = phone.replace(/\D/g, "").replace(/^0/, "62");

  const resV1 = await fetch(`${wablasDomain}/api/send-message`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      phone: normalizedPhone,
      message,
    }),
  });

  const dataV1 = await resV1.json();
  if (resV1.status !== 404 && dataV1?.code !== 404) {
    return dataV1;
  }

  const resV2 = await fetch(`${wablasDomain}/api/v2/send-message`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      data: [{ phone: normalizedPhone, message }],
    }),
  });

  return resV2.json();
}
