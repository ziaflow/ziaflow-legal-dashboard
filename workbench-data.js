export const sample = {
  title: "Hartwell v. Meridian Logistics",
  id: "M-1042",
  type: "Commercial litigation",
  court: "N.D. Illinois",
  owner: "Eleanor Vance",
  draft: "Motion for summary judgment",
  claims: [
    {
      text: "Meridian agreed to deliver each shipment within five business days.",
      source: "Logistics services agreement",
      pin: "§ 4.2 · p. 7",
      quote:
        "Carrier shall deliver each shipment within five business days following receipt.",
      checked: true,
    },
    {
      text: "The March shipment arrived nine days after receipt.",
      source: "Shipment tracking ledger",
      pin: "Ex. B · row 18",
      quote: "Consignment M-318 | Received: March 2 | Delivered: March 11.",
      checked: false,
    },
    {
      text: "Hartwell gave written notice of the delivery delay.",
      source: "Notice of nonperformance",
      pin: "Ex. C · ¶ 2",
      quote:
        "This letter serves as written notice of the delay in delivery of consignment M-318.",
      checked: false,
    },
    {
      text: "Summary judgment requires no genuine dispute as to any material fact.",
      source: "Fed. R. Civ. P. 56(a)",
      pin: "Rule 56(a) · sentence 2",
      quote:
        "The court shall grant summary judgment if the movant shows that there is no genuine dispute as to any material fact and the movant is entitled to judgment as a matter of law.",
      checked: true,
      authority: true,
    },
    {
      text: "Hartwell paid the agreed freight charge.",
      source: "Remittance advice",
      pin: "Ex. D · line 1",
      quote: "Payment received in full for consignment M-318.",
      checked: true,
    },
  ],
};
export const paths = {
  scale: "M12 3v17m-6 1h12M3 7l9-2 9 2M5 7l-3 7h6L5 7zm14 0-3 7h6l-3-7z",
  plus: "M12 5v14M5 12h14",
  folder: "M3 6h7l2 3h9v11H3z",
  file: "M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6",
  check: "m5 12 4 4L19 6",
  shield: "M12 2l8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5zM8 11l3 3 5-6",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  person: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21v-2a8 6 0 0 1 16 0v2",
  link: "m9 15 6-6m-5-2 2-2a5 5 0 0 1 7 7l-2 2m-3 3-2 2a5 5 0 0 1-7-7l2-2",
  book: "M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15",
  lock: "M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3",
  layers: "m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  chev: "m9 5 7 7-7 7",
};
