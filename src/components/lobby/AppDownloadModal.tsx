"use client";

import * as React from "react";
import { CheckCircle2, Download, Share, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useAppStore } from "@/store/useAppStore";

export function AppDownloadModal() {
  const open = useAppStore((state) => state.appDownloadModalOpen);
  const setOpen = useAppStore((state) => state.setAppDownloadModalOpen);

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="BN911 ওয়েব অ্যাপ ইনস্টল করুন"
      description="কোনো আলাদা APK ছাড়াই আপনার Android বা iPhone হোম স্ক্রিনে দ্রুতগতির BN911 অ্যাপ শর্টকাট যোগ করুন।"
    >
      <div className="space-y-4">
        <div className="rounded-card border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-emerald-600 text-white">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Android (Google Chrome)
              </h3>
              <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-slate-700">
                <li>ব্রাউজারের উপরের ডানদিকে <strong>⋮ মেনু</strong> আইকনে ট্যাপ করুন।</li>
                <li><strong>&ldquo;Add to Home screen&rdquo;</strong> বা <strong>&ldquo;Install app&rdquo;</strong> নির্বাচন করুন।</li>
                <li><strong>Install</strong> চাপলেই হোম স্ক্রিনে BN911 আইকন যুক্ত হবে।</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="rounded-card border border-amber-200 bg-amber-50/80 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-amber-500 text-white">
              <Share className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-slate-900">
                iPhone / iPad (Safari)
              </h3>
              <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-slate-700">
                <li>নিচের <strong>Share (↑)</strong> বাটনে ট্যাপ করুন।</li>
                <li>স্ক্রল করে <strong>&ldquo;Add to Home Screen&rdquo;</strong> নির্বাচন করুন।</li>
                <li>উপরে <strong>Add</strong> চাপুন এবং ফুল-স্ক্রিন লবি উপভোগ করুন।</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-btn border border-border bg-secondary/70 px-3 py-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>সম্পূর্ণ নিরাপদ HTTPS সংযোগ — কোন থার্ড-পার্টি ফাইল ডাউনলোডের প্রয়োজন নেই।</span>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setOpen(false)}
          className="w-full"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          বুঝেছি, এখন খেলুন
        </Button>
      </div>
    </Modal>
  );
}
