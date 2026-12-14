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

// The remittance identifies one posted transaction and its exact invoice line.
inquiry.ledger = {
  lines: [
    {id:'R1', title:'Vehicle repair', description:'Body repair estimate · $1,200.00', sources:['estimate','remittance']},
    {id:'M1', title:'Emergency department', description:'EOB lists $460.00 billed. Payment unverified.', sources:['eob']}
  ],
  records: [
    {id:'estimate', title:'Repair estimate · p. 1, item R1', text:'Fictional estimate RE-14 · Elena Morales · Collision of October 14, 2025. Item R1: body repair, $1,200.00 estimated.'},
    {id:'remittance', title:'Insurance remittance · p. 2, row 4', text:'Fictional posted payment INS-17 · Morales collision · Row 4: $750.00 paid to repairer against RE-14 item R1.',
      kind:'posted-payment', transaction:'INS-17', line:'R1', cents:75000},
    {id:'eob', title:'Explanation of benefits · p. 1, service M1', text:'Fictional EOB · Elena Morales · October 14, 2025. Emergency department service M1: $460.00 billed. No payment receipt or posting is recorded.'}
  ],
  followUp:'Hello Elena, could you confirm whether an itemized hospital statement showing any posted payments is available for review? Please wait for secure sharing instructions.'
};

export function verifiedPayments(line, records) {
  const payments = new Map();
  for (const record of records) {
    if (record.kind !== 'posted-payment' || !record.transaction) continue;
    const previous = payments.get(record.transaction);
    if (previous && (previous.line !== record.line || previous.cents !== record.cents)) {
      payments.set(record.transaction, {conflict:true});
    } else if (!previous) {
      payments.set(record.transaction, record);
    }
  }
  return [...payments.values()].filter(record => record.line === line.id &&
    line.sources.includes(record.id) && Number.isSafeInteger(record.cents) && record.cents > 0)
    .reduce((sum, record) => sum + record.cents, 0);
}
