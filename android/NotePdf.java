package io.github.npdevil007.sketchbook;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.pdf.PdfDocument;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

// A4 in points. Break pages at full line boundaries, including for multiline notes.
final class NotePdf {
    private static final int WIDTH = 595, HEIGHT = 842, MARGIN = 52;
    private static final int TEXT_WIDTH = WIDTH - 2 * MARGIN;

    private static StaticLayout layout(String text, boolean heading, Typeface face) {
        TextPaint paint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(heading ? 0xff163f39 : 0xff172527);
        paint.setTextSize(heading ? 22 : 12);
        paint.setTypeface(heading ? Typeface.create(face, Typeface.BOLD) : face);
        return StaticLayout.Builder.obtain(text, 0, text.length(), paint, TEXT_WIDTH)
            .setAlignment(Layout.Alignment.ALIGN_NORMAL)
            .setLineSpacing(heading ? 2 : 4, 1)
            .build();
    }

    static void write(File file, String title, String text, Typeface face) throws IOException {
        StaticLayout head = layout(title, true, face);
        StaticLayout body = layout(text, false, face);
        Paint number = new Paint(Paint.ANTI_ALIAS_FLAG);
        number.setColor(0xff617773);
        number.setTextSize(10);
        PdfDocument pdf = new PdfDocument();
        try (FileOutputStream out = new FileOutputStream(file)) {
            int first = 0, pageIndex = 0;
            while (first < body.getLineCount()) {
                PdfDocument.Page page = pdf.startPage(new PdfDocument.PageInfo.Builder(
                    WIDTH, HEIGHT, ++pageIndex).create());
                Canvas canvas = page.getCanvas();
                int top = MARGIN;
                if (pageIndex == 1) {
                    canvas.save();
                    canvas.translate(MARGIN, top);
                    head.draw(canvas);
                    canvas.restore();
                    top += head.getHeight() + 16;
                }
                int start = body.getLineTop(first), next = first + 1;
                while (next < body.getLineCount() &&
                    body.getLineBottom(next) - start <= HEIGHT - MARGIN - top) next++;
                canvas.save();
                canvas.clipRect(MARGIN, top, WIDTH - MARGIN, top + body.getLineBottom(next - 1) - start);
                canvas.translate(MARGIN, top - start);
                body.draw(canvas);
                canvas.restore();
                canvas.drawText(Integer.toString(pageIndex), WIDTH / 2f, HEIGHT - 26, number);
                pdf.finishPage(page);
                first = next;
            }
            pdf.writeTo(out);
        } finally {
            pdf.close();
        }
    }
}
