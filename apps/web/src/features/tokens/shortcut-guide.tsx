import { Guide } from "@/components/shared/guide";
import { FullGuide } from "@/features/tokens/full-guide";
import addImage from "@/features/tokens/images/shortcut-add.webp";
import addressImage from "@/features/tokens/images/shortcut-address.webp";
import albumsImage from "@/features/tokens/images/shortcut-albums.webp";
import allowImage from "@/features/tokens/images/shortcut-allow.webp";
import automationImage from "@/features/tokens/images/shortcut-automation.webp";
import chooseImage from "@/features/tokens/images/shortcut-choose.webp";
import convertImage from "@/features/tokens/images/shortcut-convert.webp";
import fileImage from "@/features/tokens/images/shortcut-file.webp";
import findImage from "@/features/tokens/images/shortcut-find.webp";
import headerImage from "@/features/tokens/images/shortcut-header.webp";
import ifDateImage from "@/features/tokens/images/shortcut-if-date.webp";
import ifExactlyImage from "@/features/tokens/images/shortcut-if-exactly.webp";
import ifImage from "@/features/tokens/images/shortcut-if.webp";
import ifItemImage from "@/features/tokens/images/shortcut-if-item.webp";
import ifTodayImage from "@/features/tokens/images/shortcut-if-today.webp";
import imagesImage from "@/features/tokens/images/shortcut-images.webp";
import inputImage from "@/features/tokens/images/shortcut-input.webp";
import insideImage from "@/features/tokens/images/shortcut-inside.webp";
import nameImage from "@/features/tokens/images/shortcut-name.webp";
import notifyImage from "@/features/tokens/images/shortcut-notify.webp";
import orderImage from "@/features/tokens/images/shortcut-order.webp";
import photosImage from "@/features/tokens/images/shortcut-photos.webp";
import repeatImage from "@/features/tokens/images/shortcut-repeat.webp";
import runInsideImage from "@/features/tokens/images/shortcut-run-inside.webp";
import runImage from "@/features/tokens/images/shortcut-run.webp";
import shareImage from "@/features/tokens/images/shortcut-share.webp";
import urlImage from "@/features/tokens/images/shortcut-url.webp";
import whenImage from "@/features/tokens/images/shortcut-when.webp";
import { text } from "@/utils/text";

const t = text.settingsPage.tokens.upload;

export const ShortcutGuide = () => (
  <FullGuide show={t.guideShow}>
    <Guide
      mark={1}
      {...t.guide.create}
      images={[addImage, nameImage, repeatImage, inputImage, shareImage, imagesImage]}
    />
    <Guide mark={2} {...t.guide.actions} images={[convertImage, insideImage, urlImage, notifyImage, orderImage]} />
    <Guide mark={3} {...t.guide.request} images={[addressImage, headerImage, fileImage]} />
    <Guide mark={4} {...t.guide.use} />
    <Guide mark={5} {...t.guide.find} images={[findImage, albumsImage]} />
    <Guide
      mark={6}
      {...t.guide.today}
      images={[
        runImage,
        repeatImage,
        photosImage,
        runInsideImage,
        ifImage,
        ifItemImage,
        ifDateImage,
        ifExactlyImage,
        ifTodayImage,
      ]}
    />
    <Guide mark={7} {...t.guide.automatic} images={[automationImage, whenImage, chooseImage, allowImage]} />
    <Guide mark={8} {...t.guide.widget} />
  </FullGuide>
);
