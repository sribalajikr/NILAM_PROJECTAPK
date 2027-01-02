import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

// Share utilities for Nilam — strictly excludes private owner price!

export function buildShareText(land) {
  const lines = [];
  lines.push(`📍 *${land.name}*`);
  if (land.area) {
    lines.push(`📐 Area: ${land.area}`);
  }
  lines.push('');
  lines.push(`🏠 *Address:*`);
  lines.push(land.address);

  if (land.mapsLink) {
    lines.push(`🗺️ Location Map: ${land.mapsLink}`);
  }

  if (land.landmarkName) {
    lines.push('');
    lines.push(`🚩 *Landmark:* ${land.landmarkName}`);
  }

  if (land.notes) {
    lines.push('');
    lines.push(`📝 *Site Details:* ${land.notes}`);
  }

  lines.push('');
  lines.push(`Shared via Nilam`);
  return lines.join('\n');
}

// Convert any dataURL (including SVG sample art) into a real JPEG File for WhatsApp/Web Share compatibility
export function dataUrlToJpegFile(dataUrl, filename) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 800;
      canvas.height = img.naturalHeight || 500;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Could not convert image'));
            return;
          }
          const safeName = `${filename.replace(/[^a-z0-9_-]/gi, '_')}.jpg`;
          resolve(new File([blob], safeName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.9
      );
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export async function getShareFiles(land, selectedIndices = null, includeLandmark = true) {
  const files = [];
  if (Array.isArray(land.images)) {
    for (let i = 0; i < land.images.length; i++) {
      if (selectedIndices && !selectedIndices.includes(i)) continue;
      try {
        files.push(await dataUrlToJpegFile(land.images[i], `${land.name}_land_${i + 1}`));
      } catch {
        // skip invalid image
      }
    }
  }
  if (includeLandmark && land.landmarkImage) {
    try {
      files.push(await dataUrlToJpegFile(land.landmarkImage, `${land.name}_landmark`));
    } catch {
      // skip
    }
  }
  return files;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function writeFilesToCache(files) {
  const uris = [];
  const batchId = Date.now();
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const base64 = await fileToBase64(file);
    const res = await Filesystem.writeFile({
      path: `nilam-share/${batchId}_${i}_${file.name}`,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    });
    uris.push(res.uri);
  }
  return uris;
}

export async function saveFilesToDevice(files) {
  if (Capacitor.isNativePlatform()) {
    const savedNames = [];
    for (const file of files) {
      const base64 = await fileToBase64(file);
      await Filesystem.writeFile({
        path: `Nilam/${Date.now()}_${file.name}`,
        data: base64,
        directory: Directory.Documents,
        recursive: true,
      });
      savedNames.push(file.name);
    }
    return { count: savedNames.length, location: 'Documents/Nilam' };
  }

  files.forEach((file) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  });
  return { count: files.length, location: 'Downloads' };
}

export async function nativeShareLand(land, selectedIndices = null, includeLandmark = true) {
  const text = buildShareText(land);
  const files = await getShareFiles(land, selectedIndices, includeLandmark);

  if (Capacitor.isNativePlatform()) {
    if (files.length > 0) {
      const uris = await writeFilesToCache(files);
      await Share.share({
        title: land.name,
        text,
        files: uris,
        dialogTitle: 'Share Site Details & Photos',
      });
      return { supported: true, withFiles: true, fileCount: files.length };
    }

    await Share.share({
      title: land.name,
      text,
      dialogTitle: 'Share Site Details',
    });
    return { supported: true, withFiles: false, fileCount: 0 };
  }

  if (!navigator.share) {
    return { supported: false, reason: 'unavailable' };
  }

  if (files.length > 0 && navigator.canShare && navigator.canShare({ files })) {
    await navigator.share({
      title: land.name,
      text,
      files,
    });
    return { supported: true, withFiles: true, fileCount: files.length };
  }

  // Fallback to text-only native share if browser blocks file sharing
  await navigator.share({
    title: land.name,
    text,
  });
  return { supported: true, withFiles: false, fileCount: 0 };
}

export async function shareOrSaveSiteCard(land) {
  const cardFile = await generateSiteCardPng(land);
  const text = buildShareText(land);

  if (Capacitor.isNativePlatform()) {
    const uris = await writeFilesToCache([cardFile]);
    await Share.share({
      title: land.name,
      text,
      files: uris,
      dialogTitle: 'Share Site Brochure Card',
    });
    return { shared: true };
  }

  if (navigator.share && navigator.canShare && navigator.canShare({ files: [cardFile] })) {
    await navigator.share({
      title: land.name,
      text,
      files: [cardFile],
    });
    return { shared: true };
  }

  await saveFilesToDevice([cardFile]);
  return { shared: false, saved: true };
}

// Generate a single clean Site Brochure PNG (Land Photo + Landmark Photo + Details, NO PRICE)
export async function generateSiteCardPng(land) {
  const width = 900;
  const height = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#F7F8FC';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = '#312E81';
  ctx.fillRect(0, 0, width, 110);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(land.name || 'Site Details', 40, 58);
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(land.area ? `Area: ${land.area}  •  Nilam Site Card` : 'Nilam Site Card', 40, 90);

  const loadImg = (src) =>
    new Promise((res) => {
      if (!src) return res(null);
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });

  const mainImg = await loadImg(land.images?.[0]);
  const lmImg = await loadImg(land.landmarkImage);

  // Main Land Photo
  if (mainImg) {
    ctx.drawImage(mainImg, 40, 135, 820, 380);
  } else {
    ctx.fillStyle = '#E2E6F0';
    ctx.fillRect(40, 135, 820, 380);
  }

  // Details Card
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(40, 535, 820, 465);
  ctx.strokeStyle = '#E2E6F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 535, 820, 465);

  ctx.fillStyle = '#312E81';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SITE ADDRESS', 68, 580);

  ctx.fillStyle = '#111827';
  ctx.font = '22px sans-serif';
  const wrapText = (text, x, y, maxW, lineH) => {
    const words = (text || '').split(' ');
    let line = '';
    let curY = y;
    for (const w of words) {
      const test = line + w + ' ';
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line.trim(), x, curY);
        line = w + ' ';
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line.trim()) ctx.fillText(line.trim(), x, curY);
    return curY + lineH;
  };

  let nextY = wrapText(land.address, 68, 615, lmImg ? 540 : 760, 30);

  if (land.landmarkName) {
    nextY += 14;
    ctx.fillStyle = '#B45309';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('NEARBY LANDMARK', 68, nextY);
    nextY += 32;
    ctx.fillStyle = '#111827';
    ctx.font = '21px sans-serif';
    nextY = wrapText(land.landmarkName, 68, nextY, lmImg ? 540 : 760, 28);
  }

  if (land.notes) {
    nextY += 12;
    ctx.fillStyle = '#4B5563';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('SITE NOTES', 68, nextY);
    nextY += 28;
    ctx.font = '19px sans-serif';
    wrapText(land.notes, 68, nextY, lmImg ? 540 : 760, 26);
  }

  if (lmImg) {
    ctx.drawImage(lmImg, 640, 565, 190, 190);
    ctx.fillStyle = '#B45309';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Landmark Photo', 672, 780);
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(new File([blob], `${(land.name || 'site').replace(/[^a-z0-9_-]/gi, '_')}_card.png`, { type: 'image/png' }));
    }, 'image/png');
  });
}
