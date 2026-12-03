import React from 'react';
import { LegalDocumentScreen } from '../components/LegalDocumentScreen';
import { PRICING_BODY, PRICING_TITLE } from '../constants/legalContent';

export default function PricingPage() {
  return <LegalDocumentScreen title={PRICING_TITLE} body={PRICING_BODY} path="/cennik" />;
}
