import QRCode from "qrcode";

export async function createQrDataUrl(
  text: string,
  options: { size?: number } = {},
): Promise<string> {
  return QRCode.toDataURL(text, {
    width: options.size ?? 960,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#14120E", light: "#FFFFFF" },
  });
}
