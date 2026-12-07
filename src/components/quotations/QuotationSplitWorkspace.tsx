import type { ReactNode } from "react";

interface QuotationSplitWorkspaceProps {
  editorContent: ReactNode;
  editorClassName?: string;
  previewTitle: ReactNode;
  previewSubtitle: ReactNode;
  previewContent: ReactNode;
}

/**
 * Side-by-side desktop quotation workspace where the left form editor and right
 * live A4 preview maintain independent pointer-scoped scroll containers (`xl` and up)
 * so scrolling one side keeps the other stationary.
 */
export function QuotationSplitWorkspace({
  editorContent,
  editorClassName = "",
  previewTitle,
  previewSubtitle,
  previewContent,
}: QuotationSplitWorkspaceProps) {
  return (
    <div className="grid grid-cols-1 items-stretch gap-5 xl:h-[calc(100vh-17rem)] xl:min-h-[420px] xl:grid-cols-12">
      <div
        data-testid="quotation-editor-pane"
        className={`xl:col-span-5 xl:h-full xl:min-h-0 xl:overflow-y-auto xl:overscroll-y-contain ${editorClassName}`}
      >
        {editorContent}
      </div>

      <div className="flex flex-col space-y-2 xl:col-span-7 xl:h-full xl:min-h-0">
        <div className="flex shrink-0 items-center justify-between gap-2 px-1">
          {previewTitle}
          {previewSubtitle}
        </div>
        <div
          data-testid="quotation-preview-pane"
          className="overflow-auto rounded-xl border border-border bg-muted/30 p-3 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain"
        >
          {previewContent}
        </div>
      </div>
    </div>
  );
}
