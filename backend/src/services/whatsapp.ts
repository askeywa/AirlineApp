import axios from 'axios';

const graphBase = 'https://graph.facebook.com/v19.0';

export async function sendWhatsappText(toWaId: string, body: string): Promise<boolean> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    // eslint-disable-next-line no-console
    console.error('Missing WhatsApp credentials');
    return false;
  }

  try {
    const resp = await axios.post(
      `${graphBase}/${phoneNumberId}/messages`,
      {
        messaging_product: 'whatsapp',
        to: toWaId,
        type: 'text',
        text: { body },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    // eslint-disable-next-line no-console
    console.log('WhatsApp send ok:', resp.status, resp.data?.messages?.[0]?.id || 'no-id');
    return true;
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('WhatsApp send error:', err?.response?.status, err?.response?.data || err?.message || err);
    return false;
  }
}
