import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";

interface ContentCard {
  title: string;
  description: string;
}

interface MarketingPageProps {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  highlights: ContentCard[];
  detailBlocks: ContentCard[];
  primaryCta: {
    label: string;
    to: string;
  };
  secondaryCta?: {
    label: string;
    to: string;
  };
}

const MarketingPage = ({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  highlights,
  detailBlocks,
  primaryCta,
  secondaryCta,
}: MarketingPageProps) => {
  return (
    <Layout>
      <section className="pb-16">
        <div className="relative isolate overflow-hidden">
          <img src={image} alt={imageAlt} className="h-[58vh] w-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-black/55" />
          <div className="absolute inset-0 flex items-end">
            <div className="container mx-auto px-4 pb-12">
              <motion.div
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl rounded-[2rem] border border-border bg-card/80 p-8 backdrop-blur"
              >
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
                <h1 className="mt-4 font-display text-4xl font-bold text-foreground md:text-6xl">{title}</h1>
                <p className="mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">{description}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to={primaryCta.to}>
                    <Button className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
                      {primaryCta.label}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  {secondaryCta && (
                    <Link to={secondaryCta.to}>
                      <Button variant="outline">{secondaryCta.label}</Button>
                    </Link>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 pt-12">
          <div className="grid gap-6 md:grid-cols-3">
            {highlights.map((item, index) => (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.12 }}
                className="rounded-[1.75rem] border border-border bg-card p-6"
              >
                <h2 className="font-display text-2xl font-semibold text-foreground">{item.title}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.description}</p>
              </motion.article>
            ))}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {detailBlocks.map((item, index) => (
              <motion.section
                key={item.title}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.12 }}
                className="rounded-[2rem] border border-border bg-secondary/40 p-8"
              >
                <h2 className="font-display text-3xl font-bold text-foreground">{item.title}</h2>
                <p className="mt-4 text-base leading-7 text-muted-foreground">{item.description}</p>
              </motion.section>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default MarketingPage;
