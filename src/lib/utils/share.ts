export type ShareNetwork = "facebook" | "whatsapp" | "x";

export function shareUrl(network: ShareNetwork, title: string, address = window.location.href): string {
  const url = encodeURIComponent(address);
  const text = encodeURIComponent(title);
  switch (network) {
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    case "whatsapp":
      return `https://api.whatsapp.com/send?text=${text}%20${url}`;
    case "x":
      return `https://x.com/intent/post?text=${text}&url=${url}`;
  }
}

export function openShare(network: ShareNetwork, title: string, address?: string) {
  window.open(shareUrl(network, title, address), "_blank", "noopener,noreferrer");
}
