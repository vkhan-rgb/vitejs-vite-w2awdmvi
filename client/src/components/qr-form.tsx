import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertQRCodeSchema, type CreateQRCode } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { useTranslation } from 'react-i18next';

interface QRFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingQRCode?: any;
}

export default function QRForm({ open, onOpenChange, editingQRCode }: QRFormProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CreateQRCode>({
    resolver: zodResolver(insertQRCodeSchema),
    defaultValues: {
      name: editingQRCode?.name || "",
      destinationUrl: editingQRCode?.destinationUrl || "",
      isActive: editingQRCode?.isActive ?? true,
    },
  });

  const createQRCodeMutation = useMutation({
    mutationFn: async (data: CreateQRCode) => {
      const url = editingQRCode ? `/api/qr-codes/${editingQRCode.id}` : "/api/qr-codes";
      const method = editingQRCode ? "PUT" : "POST";
      return await apiRequest(method, url, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qr-codes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      onOpenChange(false);
      form.reset();
      toast({
        title: editingQRCode ? t('qr.updated') : t('qr.created'),
        description: editingQRCode ? t('qr.updatedDescription') : t('qr.createdDescription'),
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: t('auth.unauthorized'),
          description: t('auth.loggedOut'),
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/login";
        }, 500);
        return;
      }
      toast({
        title: editingQRCode ? t('qr.failedToUpdate') : t('qr.failedToCreate'),
        description: error instanceof Error ? error.message : t('errors.general'),
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: CreateQRCode) => {
    setSubmitting(true);
    try {
      await createQRCodeMutation.mutateAsync(data);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingQRCode ? "Edit QR Code" : "Create New QR Code"}
          </DialogTitle>
          <DialogDescription>
            {editingQRCode 
              ? "Update your QR code settings. Changes will be reflected immediately."
              : "Create a dynamic QR code that you can update anytime without changing the code itself."
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="My QR Code"
                      {...field}
                      data-testid="input-qr-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="destinationUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Destination URL</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://example.com"
                      {...field}
                      data-testid="input-destination-url"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <div className="text-sm text-muted-foreground">
                      Enable or disable this QR code
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value || false}
                      onCheckedChange={field.onChange}
                      data-testid="switch-qr-active"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
                data-testid="button-cancel-qr"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="flex-1"
                data-testid="button-save-qr"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {editingQRCode ? "Updating..." : "Creating..."}
                  </>
                ) : (
                  editingQRCode ? "Update QR Code" : "Create QR Code"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}