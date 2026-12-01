// Fictional demo data for ZiaFlow Legal — Practice overview.
// All records are synthetic. No live accounts, filings, or client data are used.

export const DEMO_AS_OF = '2026-11-30';
export const NOW = new Date('2026-11-30T00:00:00');

export const attorneys = [
  { id: 'att-1', name: 'Eleanor Vance', role: 'Partner' },
  { id: 'att-2', name: 'Marcus Hale', role: 'Associate' },
  { id: 'att-3', name: 'Priya Nanduri', role: 'Associate' },
  { id: 'att-4', name: 'Daniel Cho', role: 'Paralegal' }
];

export const matters = [
  { id: 'M-1042', title: 'Hartwell v. Meridian Logistics, Inc.', client: 'Hartwell Industries', type: 'Litigation', status: 'Active', jurisdiction: 'U.S. District Court, N.D. Ill.', court: 'N.D. Ill.', opened: '2026-03-12', owner: 'att-1', priority: 'High', nextDeadline: '2026-12-08', summary: 'Commercial breach-of-contract dispute over a logistics services agreement; discovery in progress.', tags: ['contract', 'discovery'] },
  { id: 'M-1043', title: 'Acquisition of Solace Health Systems', client: 'Northbridge Capital', type: 'Corporate', status: 'Active', jurisdiction: 'Delaware', court: 'N/A (transactional)', opened: '2026-05-02', owner: 'att-2', priority: 'Medium', nextDeadline: '2026-12-15', summary: 'Stock purchase agreement, diligence, and regulatory approvals for healthcare acquisition.', tags: ['M&A', 'due diligence'] },
  { id: 'M-1044', title: 'Estate of R. Whitfield', client: 'Whitfield Family Trust', type: 'Probate', status: 'Active', jurisdiction: 'Cook County, IL', court: 'Cook County Probate', opened: '2026-01-20', owner: 'att-3', priority: 'Medium', nextDeadline: '2026-12-22', summary: 'Probate administration, creditor claims, and trust funding.', tags: ['probate', 'trust'] },
  { id: 'M-1045', title: 'City of Riverside v. Kowalski (zoning)', client: 'Kowalski Development LLC', type: 'Litigation', status: 'Pending', jurisdiction: 'Riverside County, CA', court: 'Riverside Superior Court', opened: '2026-06-18', owner: 'att-1', priority: 'High', nextDeadline: '2026-12-03', summary: 'Administrative appeal of zoning denial; briefing on variance standards.', tags: ['zoning', 'appeal'] },
  { id: 'M-1046', title: 'Patent License — AeroDyne Systems', client: 'AeroDyne Systems', type: 'IP', status: 'Active', jurisdiction: 'U.S. (federal)', court: 'N/A (transactional)', opened: '2026-02-11', owner: 'att-2', priority: 'Low', nextDeadline: '2027-01-09', summary: 'Exclusive patent license negotiation and royalty structure review.', tags: ['patent', 'licensing'] },
  { id: 'M-1047', title: 'Employment Dispute — Chen v. Atlas Retail', client: 'Atlas Retail Group', type: 'Employment', status: 'Closed', jurisdiction: 'S.D.N.Y.', court: 'S.D.N.Y.', opened: '2025-11-04', owner: 'att-3', priority: 'Low', nextDeadline: null, summary: 'Settled wage-and-hour class action; final accounting pending.', tags: ['employment', 'settlement'] },
  { id: 'M-1048', title: 'Commercial Lease — 440 Harbor Plaza', client: 'Harbor Plaza LLC', type: 'Real Estate', status: 'Active', jurisdiction: 'King County, WA', court: 'N/A (transactional)', opened: '2026-07-01', owner: 'att-1', priority: 'Medium', nextDeadline: '2026-12-18', summary: 'Lease negotiation for mixed-use development; tenant improvements.', tags: ['lease', 'commercial'] },
  { id: 'M-1049', title: 'In re: Braddock Chapter 11', client: 'Braddock Manufacturing', type: 'Bankruptcy', status: 'On hold', jurisdiction: 'Bankr. E.D. Pa.', court: 'Bankr. E.D. Pa.', opened: '2026-04-22', owner: 'att-2', priority: 'High', nextDeadline: '2026-12-30', summary: 'Chapter 11 reorganization; stayed pending financing commitment.', tags: ['bankruptcy', 'reorganization'] },
  { id: 'M-1050', title: 'Custody Modification — In re J. Delgado', client: 'J. Delgado', type: 'Family', status: 'Active', jurisdiction: 'Maricopa County, AZ', court: 'Maricopa Superior Court', opened: '2026-08-15', owner: 'att-3', priority: 'High', nextDeadline: '2026-12-05', summary: 'Petition to modify custody order; hearing on parenting plan.', tags: ['custody', 'family'] },
  { id: 'M-1051', title: 'Regulatory Compliance Review — FinServe', client: 'FinServe Advisors', type: 'Regulatory', status: 'Pending', jurisdiction: 'Federal (SEC)', court: 'N/A (regulatory)', opened: '2026-09-09', owner: 'att-4', priority: 'Medium', nextDeadline: '2027-01-15', summary: 'SEC examination response and policy remediation tracking.', tags: ['SEC', 'compliance'] }
];

export const documents = [
  { id: 'D-2001', matterId: 'M-1042', title: 'Complaint — Hartwell v. Meridian', type: 'Pleading', status: 'Filed', filedDate: '2026-03-20', size: '1.2 MB', notes: 'Filed in N.D. Ill.; service completed 2026-03-27.' },
  { id: 'D-2002', matterId: 'M-1042', title: 'Discovery Plan (Joint)', type: 'Discovery', status: 'Filed', filedDate: '2026-04-10', size: '340 KB', notes: 'Agreed schedule; fact discovery closes 2026-12-15.' },
  { id: 'D-2003', matterId: 'M-1042', title: 'Meridian Document Production — Batch 1', type: 'Discovery', status: 'Reviewed', filedDate: '2026-09-02', size: '8.4 MB', notes: 'Privilege log pending for 12 withheld items.' },
  { id: 'D-2004', matterId: 'M-1043', title: 'Letter of Intent — Solace Health', type: 'Agreement', status: 'Draft', filedDate: null, size: '220 KB', notes: 'Draft v3; markup from seller counsel received.' },
  { id: 'D-2005', matterId: 'M-1043', title: 'Diligence Checklist', type: 'Checklist', status: 'Reviewed', filedDate: null, size: '95 KB', notes: '87% complete; open items on licensure.' },
  { id: 'D-2006', matterId: 'M-1044', title: 'Petition for Probate', type: 'Pleading', status: 'Filed', filedDate: '2026-02-03', size: '510 KB', notes: 'Letters testamentary issued 2026-02-18.' },
  { id: 'D-2007', matterId: 'M-1045', title: 'Brief in Support of Variance', type: 'Brief', status: 'Draft', filedDate: null, size: '640 KB', notes: 'Drafting; cites municipal code § 17.42.' },
  { id: 'D-2008', matterId: 'M-1046', title: 'Draft Patent License Agreement', type: 'Agreement', status: 'Draft', filedDate: null, size: '1.1 MB', notes: 'Royalty tiers under review.' },
  { id: 'D-2009', matterId: 'M-1048', title: 'Lease Term Sheet', type: 'Agreement', status: 'Reviewed', filedDate: null, size: '180 KB', notes: 'Landlord comments incorporated.' },
  { id: 'D-2010', matterId: 'M-1050', title: 'Petition to Modify Custody', type: 'Pleading', status: 'Filed', filedDate: '2026-09-01', size: '430 KB', notes: 'Service on respondent completed.' },
  { id: 'D-2011', matterId: 'M-1051', title: 'SEC Response Letter', type: 'Correspondence', status: 'Draft', filedDate: null, size: '260 KB', notes: 'Awaiting client sign-off.' }
];

export const exhibits = [
  { id: 'E-3001', matterId: 'M-1042', docId: 'D-2003', label: 'Exhibit A', title: 'Logistics Services Agreement (2024)', reviewStatus: 'Reviewed', custodyNotes: 'Original in firm vault, Box 12; scan on file. Chain of custody intact.' },
  { id: 'E-3002', matterId: 'M-1042', docId: 'D-2003', label: 'Exhibit B', title: 'Email chain — Q3 2025 routing dispute', reviewStatus: 'Pending', custodyNotes: 'Received from client 2026-09-15; authenticity to be confirmed.' },
  { id: 'E-3003', matterId: 'M-1045', docId: null, label: 'Exhibit 1', title: 'City zoning decision letter', reviewStatus: 'Reviewed', custodyNotes: 'Certified copy filed with appeal.' },
  { id: 'E-3004', matterId: 'M-1045', docId: null, label: 'Exhibit 2', title: 'Site plan and variance request', reviewStatus: 'Needs attention', custodyNotes: 'Scale and legend incomplete; revised plan requested.' },
  { id: 'E-3005', matterId: 'M-1050', docId: 'D-2010', label: 'Exhibit C', title: 'Parenting plan (current order)', reviewStatus: 'Reviewed', custodyNotes: 'Certified copy from court; stored in matter folder.' },
  { id: 'E-3006', matterId: 'M-1046', docId: 'D-2008', label: 'Exhibit D', title: 'Patent assignment record', reviewStatus: 'Pending', custodyNotes: 'USPTO assignment confirmation pending.' }
];

export const research = [
  { id: 'R-4001', title: 'Breach of contract — damages measure', type: 'Case law', jurisdiction: '7th Cir.', citation: 'Hadley v. Baxendale, 9 Ex. 341 (1854)', sourceUrl: 'https://example.org/case/hadley', reviewStatus: 'Approved', summary: 'Foundational case on foreseeability of contract damages.', lastReviewed: '2026-10-12', tags: ['contracts', 'damages'] },
  { id: 'R-4002', title: 'Federal Rules of Civil Procedure 26', type: 'Regulation', jurisdiction: 'Federal', citation: 'Fed. R. Civ. P. 26', sourceUrl: 'https://example.org/rules/frcp26', reviewStatus: 'Approved', summary: 'Discovery scope and proportionality.', lastReviewed: '2026-09-30', tags: ['discovery', 'procedure'] },
  { id: 'R-4003', title: 'Delaware General Corporation Law § 251', type: 'Statute', jurisdiction: 'Delaware', citation: 'Del. Code Ann. tit. 8, § 251', sourceUrl: 'https://example.org/statute/dgcl251', reviewStatus: 'Approved', summary: 'Merger authorization requirements.', lastReviewed: '2026-11-02', tags: ['M&A', 'corporate'] },
  { id: 'R-4004', title: 'Municipal Zoning Code § 17.42', type: 'Ordinance', jurisdiction: 'Riverside County, CA', citation: 'Riverside Cnty. Code § 17.42', sourceUrl: 'https://example.org/ordinance/riverside17-42', reviewStatus: 'Pending', summary: 'Variance standards; unverified against latest amendment.', lastReviewed: '2026-08-19', tags: ['zoning', 'variance'] },
  { id: 'R-4005', title: 'SEC Regulation S-K Item 303', type: 'Regulation', jurisdiction: 'Federal (SEC)', citation: '17 C.F.R. § 229.303', sourceUrl: 'https://example.org/reg/sk303', reviewStatus: 'Needs review', summary: 'MD&A disclosure requirements for filings.', lastReviewed: '2026-07-22', tags: ['SEC', 'disclosure'] },
  { id: 'R-4006', title: 'Arizona parenting-time guidelines', type: 'Statute', jurisdiction: 'Arizona', citation: 'Ariz. Rev. Stat. § 25-403', sourceUrl: 'https://example.org/statute/az25-403', reviewStatus: 'Approved', summary: 'Best-interest factors for custody determinations.', lastReviewed: '2026-10-28', tags: ['family', 'custody'] },
  { id: 'R-4007', title: 'Bankruptcy Code § 363 (sale of assets)', type: 'Statute', jurisdiction: 'Federal (Bankruptcy)', citation: '11 U.S.C. § 363', sourceUrl: 'https://example.org/statute/11usc363', reviewStatus: 'Pending', summary: 'Use, sale, or lease of property; approval standards.', lastReviewed: '2026-09-14', tags: ['bankruptcy', 'assets'] },
  { id: 'R-4008', title: 'Employment — wage-and-hour class certification', type: 'Case law', jurisdiction: 'S.D.N.Y.', citation: 'Wal-Mart Stores, Inc. v. Dukes, 564 U.S. 338 (2011)', sourceUrl: 'https://example.org/case/dukes', reviewStatus: 'Approved', summary: 'Commonality requirements for class actions.', lastReviewed: '2026-11-10', tags: ['employment', 'class action'] }
];

export const calendar = [
  { id: 'C-5001', matterId: 'M-1045', title: 'Variance hearing', type: 'Hearing', date: '2026-12-03', time: '09:30', status: 'Scheduled', verified: false, receiptRef: null, notes: 'Date from court notice; unverified against final calendar.' },
  { id: 'C-5002', matterId: 'M-1042', title: 'Discovery cutoff', type: 'Deadline', date: '2026-12-08', time: null, status: 'Scheduled', verified: true, receiptRef: 'RCPT-7781', notes: 'Agreed in joint discovery plan.' },
  { id: 'C-5003', matterId: 'M-1050', title: 'Custody hearing — parenting plan', type: 'Hearing', date: '2026-12-05', time: '13:00', status: 'Scheduled', verified: false, receiptRef: null, notes: 'Tentative date; confirm with court.' },
  { id: 'C-5004', matterId: 'M-1043', title: 'Diligence completion target', type: 'Deadline', date: '2026-12-15', time: null, status: 'Scheduled', verified: true, receiptRef: null, notes: 'Internal target date.' },
  { id: 'C-5005', matterId: 'M-1048', title: 'Lease execution deadline', type: 'Deadline', date: '2026-12-18', time: null, status: 'Scheduled', verified: true, receiptRef: null, notes: 'Per term sheet.' },
  { id: 'C-5006', matterId: 'M-1044', title: 'Creditor claims cutoff', type: 'Deadline', date: '2026-12-22', time: null, status: 'Scheduled', verified: true, receiptRef: 'RCPT-7792', notes: 'Published notice.' },
  { id: 'C-5007', matterId: 'M-1049', title: 'Financing commitment due', type: 'Deadline', date: '2026-12-30', time: null, status: 'On hold', verified: false, receiptRef: null, notes: 'Stayed matter; date provisional.' },
  { id: 'C-5008', matterId: 'M-1042', title: 'Motion hearing — discovery dispute', type: 'Hearing', date: '2027-01-12', time: '10:00', status: 'Scheduled', verified: true, receiptRef: 'RCPT-7801', notes: 'Calendared by clerk.' },
  { id: 'C-5009', matterId: 'M-1051', title: 'SEC response due', type: 'Deadline', date: '2027-01-15', time: null, status: 'Scheduled', verified: true, receiptRef: null, notes: 'Regulatory deadline.' },
  { id: 'C-5010', matterId: 'M-1046', title: 'License execution target', type: 'Deadline', date: '2027-01-09', time: null, status: 'Scheduled', verified: true, receiptRef: null, notes: 'Internal target.' },
  { id: 'C-5011', matterId: 'M-1047', title: 'Final accounting filed', type: 'Filing', date: '2026-11-18', time: null, status: 'Completed', verified: true, receiptRef: 'RCPT-7770', notes: 'Settlement accounting submitted.' }
];

export const filings = [
  { id: 'F-6001', matterId: 'M-1042', document: 'Complaint — Hartwell v. Meridian', filedDate: '2026-03-20', court: 'N.D. Ill.', method: 'ECF', status: 'Accepted', receiptRef: 'RCPT-7710' },
  { id: 'F-6002', matterId: 'M-1042', document: 'Discovery Plan (Joint)', filedDate: '2026-04-10', court: 'N.D. Ill.', method: 'ECF', status: 'Accepted', receiptRef: 'RCPT-7718' },
  { id: 'F-6003', matterId: 'M-1044', document: 'Petition for Probate', filedDate: '2026-02-03', court: 'Cook County Probate', method: 'E-file', status: 'Accepted', receiptRef: 'RCPT-7702' },
  { id: 'F-6004', matterId: 'M-1050', document: 'Petition to Modify Custody', filedDate: '2026-09-01', court: 'Maricopa Superior Court', method: 'E-file', status: 'Accepted', receiptRef: 'RCPT-7755' },
  { id: 'F-6005', matterId: 'M-1047', document: 'Final Accounting', filedDate: '2026-11-18', court: 'S.D.N.Y.', method: 'ECF', status: 'Accepted', receiptRef: 'RCPT-7770' },
  { id: 'F-6006', matterId: 'M-1045', document: 'Brief in Support of Variance', filedDate: null, court: 'Riverside Superior Court', method: 'E-file', status: 'Pending', receiptRef: null },
  { id: 'F-6007', matterId: 'M-1051', document: 'SEC Response Letter', filedDate: null, court: 'SEC (EDGAR)', method: 'Portal', status: 'Pending', receiptRef: null },
  { id: 'F-6008', matterId: 'M-1043', document: 'Hartwell — N/A placeholder', filedDate: null, court: 'N/A', method: 'N/A', status: 'Draft', receiptRef: null }
];

export const timeEntries = [
  { id: 'T-7001', matterId: 'M-1042', attorney: 'att-1', hours: 4.5, date: '2026-11-20', description: 'Discovery review', billed: false },
  { id: 'T-7002', matterId: 'M-1042', attorney: 'att-2', hours: 2.0, date: '2026-11-21', description: 'Document production QC', billed: false },
  { id: 'T-7003', matterId: 'M-1043', attorney: 'att-2', hours: 6.0, date: '2026-11-18', description: 'Diligence review', billed: true },
  { id: 'T-7004', matterId: 'M-1044', attorney: 'att-3', hours: 1.5, date: '2026-11-22', description: 'Creditor claims review', billed: false },
  { id: 'T-7005', matterId: 'M-1048', attorney: 'att-1', hours: 3.0, date: '2026-11-24', description: 'Lease negotiation', billed: false },
  { id: 'T-7006', matterId: 'M-1050', attorney: 'att-3', hours: 2.5, date: '2026-11-25', description: 'Hearing prep', billed: false }
];

export const communications = [
  { id: 'CM-8001', matterId: 'M-1042', date: '2026-11-18', channel: 'Email', direction: 'Inbound', from: 'Client — Hartwell Industries', to: 'Eleanor Vance', subject: 'Document production timing', body: 'Requesting status on Meridian document production and whether privilege log will be ready before discovery cutoff.', read: true },
  { id: 'CM-8002', matterId: 'M-1042', date: '2026-11-20', channel: 'Email', direction: 'Outbound', from: 'Eleanor Vance', to: 'Client — Hartwell Industries', subject: 'Re: Document production timing', body: 'Privilege log in progress; 12 items withheld. Expect delivery by 2026-11-30. No action required from client.', read: true },
  { id: 'CM-8003', matterId: 'M-1043', date: '2026-11-15', channel: 'Meeting', direction: 'Internal', from: 'Marcus Hale', to: 'Deal team', subject: 'Diligence open items', body: 'Licensure items outstanding; seller to provide by 2026-11-28. Timeline at risk if delayed.', read: true },
  { id: 'CM-8004', matterId: 'M-1045', date: '2026-11-22', channel: 'Email', direction: 'Inbound', from: 'Opposing counsel — City of Riverside', to: 'Eleanor Vance', subject: 'Hearing date confirmation', body: 'Confirming 2026-12-03 hearing and requesting joint stipulation on exhibit list.', read: false },
  { id: 'CM-8005', matterId: 'M-1050', date: '2026-11-24', channel: 'Phone', direction: 'Inbound', from: 'Client — J. Delgado', to: 'Priya Nanduri', subject: 'Parenting plan questions', body: 'Client questions regarding proposed parenting-time schedule; notes taken.', read: true },
  { id: 'CM-8006', matterId: 'M-1051', date: '2026-11-19', channel: 'Email', direction: 'Outbound', from: 'Daniel Cho', to: 'Client — FinServe Advisors', subject: 'SEC response draft', body: 'Draft response attached for review; comments requested by 2026-11-26.', read: true }
];

export const courts = [
  { id: 'CT-9001', name: 'U.S. District Court, N.D. Ill.', jurisdiction: 'Federal (Illinois)', address: '219 S. Dearborn St., Chicago, IL 60604', phone: '(312) 435-5670', email: 'ndil_general@ilnd.uscourts.gov', website: 'https://www.ilnd.uscourts.gov', filingPortal: 'https://ecf.ilnd.uscourts.gov', hours: 'Mon–Fri 8:30–17:00', notes: 'ECF filing; emergency motions via chambers.' },
  { id: 'CT-9002', name: 'Riverside Superior Court', jurisdiction: 'California (state)', address: '4050 Main St., Riverside, CA 92501', phone: '(951) 777-3147', email: 'info@riverside.courts.ca.gov', website: 'https://www.riverside.courts.ca.gov', filingPortal: 'https://portal.riverside.courts.ca.gov', hours: 'Mon–Fri 8:00–16:00', notes: 'E-filing required for civil matters.' },
  { id: 'CT-9003', name: 'Maricopa Superior Court', jurisdiction: 'Arizona (state)', address: '201 W. Jefferson St., Phoenix, AZ 85003', phone: '(602) 506-3204', email: 'familycourt@superiorcourt.maricopa.gov', website: 'https://superiorcourt.maricopa.gov', filingPortal: 'https://efile.azcourts.gov', hours: 'Mon–Fri 8:00–17:00', notes: 'Family division; parenting plans reviewed.' },
  { id: 'CT-9004', name: 'Cook County Probate Division', jurisdiction: 'Illinois (state)', address: '118 N. Clark St., Chicago, IL 60602', phone: '(312) 603-5650', email: 'probate@cookcountyil.gov', website: 'https://www.cookcountyil.gov', filingPortal: 'https://efile.illinoiscourts.gov', hours: 'Mon–Fri 8:30–16:30', notes: 'Probate e-filing via statewide portal.' },
  { id: 'CT-9005', name: 'S.D.N.Y.', jurisdiction: 'Federal (New York)', address: '500 Pearl St., New York, NY 10007', phone: '(212) 805-0136', email: 'nyso_ecf@nysd.uscourts.gov', website: 'https://www.nysd.uscourts.gov', filingPortal: 'https://ecf.nysd.uscourts.gov', hours: 'Mon–Fri 8:30–17:00', notes: 'CM/ECF; pro hac vice required.' },
  { id: 'CT-9006', name: 'Bankr. E.D. Pa.', jurisdiction: 'Federal (Bankruptcy)', address: '900 Market St., Philadelphia, PA 19107', phone: '(215) 408-4000', email: 'ecf_help@paeb.uscourts.gov', website: 'https://www.paeb.uscourts.gov', filingPortal: 'https://ecf.paeb.uscourts.gov', hours: 'Mon–Fri 8:30–16:30', notes: 'NextGen CM/ECF.' }
];

export const templates = [
  { id: 'TPL-01', title: 'Motion and Supporting Memorandum', type: 'Motion', format: 'docx', file: 'assets/templates/Motion and supporting memorandum.docx', preview: 'Motion and supporting memorandum\n\nEditable drafting template for attorney review. Replace the bracketed prompts and tailor the document to the court, case and current rules.\n\nCaption and filing details\n[Court and division]\n[Parties and case number]\n[Filing party and counsel]\n\nRelief requested\n[State precisely what the court is asked to order.]\n\nRelevant facts\n[Use verified facts and cite the record. Identify disputed facts.]\n\nGoverning standard and argument\n[State the standard, cite checked authority, address contrary authority, and apply the law to the record.]\n\nConclusion and filing checks\n[Restate the relief.]\n[Signature, proposed order, exhibits, and service certification as applicable.]', notes: 'Reusable demo template (docx). Replace bracketed prompts.' },
  { id: 'TPL-02', title: 'Legal Brief', type: 'Brief', format: 'docx', file: 'assets/templates/Legal brief.docx', preview: 'Legal brief\n\nEditable drafting template for attorney review. Replace the bracketed prompts and tailor the document to the court, case and current rules.\n\nCaption and front matter\n[Court, case, brief type, parties and counsel. Insert tables and jurisdictional statement where required.]\n\nIssues presented\n[State each issue and requested ruling.]\n\nStatement of the case and facts\n[Describe the procedural history and relevant facts with record citations.]\n\nStandards of review\n[Identify and verify the controlling standard for each issue.]\n\nArgument\n[Separate issues into headings. Cite authority and apply it to the record. Address contrary authority and preservation where applicable.]\n\nConclusion and certificates\n[State requested disposition and insert signature and the necessary certificates.]', notes: 'Reusable demo template (docx).' },
  { id: 'TPL-03', title: 'Proposed Order and Service Certificate', type: 'Order', format: 'docx', file: 'assets/templates/Proposed order and service certificate.docx', preview: 'Proposed order and service certificate\n\nEditable drafting template for attorney review. Replace the bracketed prompts and tailor the document to the court, case and current rules.\n\nProposed order\n[Court and division]\n[Parties and case number]\n[Motion or proceeding]\n\nOperative provisions\n[Write one action per numbered paragraph. Specify dates, times and responsible parties where applicable.]\n[Judicial signature block]\n\nCertificate of service\n[Identify the document, authorized method, service date, recipients, addresses as required, and signature.]\n\nReview before filing\n[Confirm that the proposed order and certificate follow the forum\'s formatting, filing and service requirements.]', notes: 'Reusable demo template (docx).' },
  { id: 'TPL-04', title: 'Notice of Appearance', type: 'Notice', format: 'txt', file: null, preview: 'NOTICE OF APPEARANCE\n\n[Court]\n[Case caption]\n\nPlease take notice that [attorney/firm] hereby enters an appearance on behalf of [party] in the above-captioned matter.\n\nDated: [date]\n\n[Signature block]', notes: 'Sample text template (downloadable).' },
  { id: 'TPL-05', title: 'Discovery Request (Interrogatories)', type: 'Discovery', format: 'txt', file: null, preview: 'INTERROGATORIES\n\n[Court]\n[Case caption]\n\nPursuant to [rule], [requesting party] serves the following interrogatories on [responding party]...\n\n1. Identify all persons...\n2. Describe all documents...\n\n[Signature block]', notes: 'Sample text template (downloadable).' },
  { id: 'TPL-06', title: 'Client Engagement Letter', type: 'Agreement', format: 'txt', file: null, preview: 'ENGAGEMENT LETTER\n\nDate: [date]\nClient: [client]\n\nScope of representation: [describe]\nFees: [describe]\nConflicts: [disclose]\n\nPlease sign to confirm engagement.', notes: 'Sample text template (downloadable).' },
  { id: 'TPL-07', title: 'Settlement Agreement (Outline)', type: 'Agreement', format: 'txt', file: null, preview: 'SETTLEMENT AGREEMENT\n\nParties: [party A] and [party B]\n\n1. Release of claims\n2. Payment terms\n3. Confidentiality\n4. Dismissal of action\n5. Governing law\n\n[Signature blocks]', notes: 'Sample text template (downloadable).' }
];

export function attorneyName(id) { return attorneys.find(a => a.id === id)?.name || id; }
export function matterById(id) { return matters.find(m => m.id === id); }
export function documentsForMatter(id) { return documents.filter(d => d.matterId === id); }
export function exhibitsForMatter(id) { return exhibits.filter(e => e.matterId === id); }
export function calendarForMatter(id) { return calendar.filter(c => c.matterId === id); }
export function filingsForMatter(id) { return filings.filter(f => f.matterId === id); }
export function commsForMatter(id) { return communications.filter(c => c.matterId === id); }
export function timeForMatter(id) { return timeEntries.filter(t => t.matterId === id); }
