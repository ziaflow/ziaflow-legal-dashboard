// A fictional follow-up to DEMO-01. These excerpts are never static assets.
export const inquiry = {
  id: 'DEMO-01',
  subject: 'Documents for my I-10 consultation',
  sources: [
    {
      id: 'message', title: 'Message · Elena Morales',
      text: 'January 30, 2026 · 9:04 AM EST\n\nHello, I’m following up on my consultation request about the Copper State Freight collision. I’ve attached the crash report and my discharge note. I don’t have the ambulance paperwork yet. What else should I bring?',
      fact: 'Elena Morales requests a consultation and says she does not yet have the ambulance paperwork.'
    },
    {
      id: 'report', title: 'Crash report · p. 1',
      text: 'FICTIONAL CRASH REPORT · SAMPLE 152 · PAGE 1\n\nDate of incident  October 14, 2025\nLocation  I-10 eastbound, milepost 152, Phoenix\nCarrier listed  Copper State Freight LLC\n\nThis excerpt contains no finding of fault.',
      fact: 'The October 14, 2025 report lists Copper State Freight LLC and I-10 eastbound near milepost 152.'
    },
    {
      id: 'discharge', title: 'Discharge note · p. 1',
      text: 'FICTIONAL DISCHARGE NOTE · PAGE 1\n\nElena Morales · October 14, 2025\nEmergency department visit. Discharged home the same day. This excerpt does not record the method of arrival or any transport charges.',
      fact: 'The note records a same-day discharge. It does not confirm ambulance transport or charges.'
    }
  ],
  draft: 'Hello Elena,\n\nThank you for the crash report and discharge note. If you receive the ambulance run sheet, could you let us know whether it is available for review? Please hold the documents until we confirm a secure way to share them.\n\nThis inquiry is still under review. We have not confirmed representation.'
};
