import React from 'react';
import { LegalDocumentScreen } from '../components/LegalDocumentScreen';
import { DPA_BODY, DPA_TITLE } from '../constants/legalContent';

export default function DpaPage() {
  return <LegalDocumentScreen title={DPA_TITLE} body={DPA_BODY} path="/umowa-powierzenia" />;
}
