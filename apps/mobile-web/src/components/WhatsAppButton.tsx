import React, { useState } from "react";
import { Button } from "@crm-antena1/ui";
import { useWhatsAppAction } from "../hooks/useWhatsAppAction";

interface WhatsAppButtonProps {
  phone: string | null | undefined;
  label?: string;
  dealId?: string | null;
  contactId?: string | null;
  organizationId?: string | null;
}

export function WhatsAppButton({
  phone,
  label = "WhatsApp",
  dealId,
  contactId,
  organizationId,
}: WhatsAppButtonProps) {
  const { sendWhatsApp } = useWhatsAppAction();
  const [sending, setSending] = useState(false);

  if (!phone) return null;

  return (
    <Button
      label={label}
      variant="secondary"
      loading={sending}
      onPress={async () => {
        setSending(true);
        try {
          await sendWhatsApp({ phone, dealId, contactId, organizationId });
        } finally {
          setSending(false);
        }
      }}
    />
  );
}
