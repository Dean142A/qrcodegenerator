// lib/qrGenerator.ts
import QRCode from 'qrcode'

export type QrFormat = 'png' | 'jpg' | 'pdf'

export async function generateQrBase64(url: string): Promise<string> {
  const dataUrl = await QRCode.toDataURL(url, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 512,
    color: {
      dark: '#0e1117',
      light: '#ffffff',
    },
  })
  // Strip the data:image/png;base64, prefix
  return dataUrl.split(',')[1]
}

export async function generateQrBuffer(url: string): Promise<Buffer> {
  return await QRCode.toBuffer(url, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 512,
    color: {
      dark: '#0e1117',
      light: '#ffffff',
    },
  })
}

export async function generateQrSvg(url: string): Promise<string> {
  return await QRCode.toString(url, {
    type: 'svg',
    errorCorrectionLevel: 'H',
    margin: 2,
    color: {
      dark: '#0e1117',
      light: '#ffffff',
    },
  })
}
