import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { Check, Star, Sparkles } from 'lucide-react';

interface PricingFeature {
  text: string;
  included: boolean;
}

interface PricingPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: PricingFeature[];
  popular?: boolean;
  ctaText: string;
  ctaVariant: 'default' | 'outline';
}

export function PricingSection() {
  const { t, i18n } = useTranslation();

  const plans: PricingPlan[] = [
    {
      name: t('landing.pricing.free.name'),
      price: t('landing.pricing.free.price'),
      period: t('landing.pricing.free.period'),
      description: t('landing.pricing.free.description'),
      features: [
        { text: t('landing.pricing.features.manuscripts', { count: 3 }), included: true },
        { text: t('landing.pricing.features.aiAnalysis'), included: true },
        { text: t('landing.pricing.features.ghostText'), included: true },
        { text: t('landing.pricing.features.autoSave'), included: true },
        { text: t('landing.pricing.features.versionHistory'), included: true },
        { text: t('landing.pricing.features.exportWord'), included: true },
        { text: t('landing.pricing.features.advancedAiAnalysis'), included: false },
        { text: t('landing.pricing.features.advancedGhostText'), included: false },
        { text: t('landing.pricing.features.writingStats'), included: false },
      ],
      ctaText: t('landing.pricing.free.cta'),
      ctaVariant: 'outline',
    },
    {
      name: t('landing.pricing.pro.name'),
      price: t('landing.pricing.pro.price'),
      period: t('landing.pricing.pro.period'),
      description: t('landing.pricing.pro.description'),
      features: [
        { text: t('landing.pricing.features.unlimitedManuscripts'), included: true },
        { text: t('landing.pricing.features.advancedAiAnalysis'), included: true },
        { text: t('landing.pricing.features.advancedGhostText'), included: true },
        { text: t('landing.pricing.features.autoSave'), included: true },
        { text: t('landing.pricing.features.unlimitedVersionHistory'), included: true },
        { text: t('landing.pricing.features.advancedExport'), included: true },
        { text: t('landing.pricing.features.characterAnalysis'), included: true },
        { text: t('landing.pricing.features.plotTracking'), included: true },
        { text: t('landing.pricing.features.writingStats'), included: true },
      ],
      popular: true,
      ctaText: t('landing.pricing.pro.cta'),
      ctaVariant: 'default',
    },
  ];

  return (
    <section id="pricing" className="relative py-24 px-6 lg:px-8 overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/[0.03] via-transparent to-pink-500/[0.03]" />
      
      <div className="relative max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-6 gradient-text-subtle" suppressHydrationWarning={true}>
            {t('landing.pricing.title')}
          </h2>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed" suppressHydrationWarning={true}>
            {t('landing.pricing.subtitleLine1')}<br />
            {t('landing.pricing.subtitleLine2')}
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: index * 0.2 }}
              viewport={{ once: true }}
            >
              <Card
                className={`relative p-8 bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] hover:border-purple-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/10 hover:scale-[1.02] transform-gpu ${
                  plan.popular ? 'ring-2 ring-purple-500/50 scale-105 hover:scale-[1.07]' : ''
                }`}
              >
                {/* Popular Badge */}
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 text-sm font-medium border-0" suppressHydrationWarning={true}>
                      <Star className="w-3 h-3 mr-1" />
                      {t('landing.pricing.pro.popular')}
                    </Badge>
                  </div>
                )}

                {/* Plan Header */}
                <div className="text-center mb-8">
                  <div className="flex items-center justify-center mb-4">
                    {plan.popular ? (
                      <div className="p-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-full">
                        <Sparkles className="w-8 h-8 text-purple-400" />
                      </div>
                    ) : (
                      <div className="p-3 bg-white/[0.05] rounded-full">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                          <div className="w-4 h-4 rounded-full bg-gradient-to-r from-purple-400 to-pink-400" />
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <h3 className="text-2xl font-bold text-white mb-2" suppressHydrationWarning={true}>{plan.name}</h3>
                  <p className="text-gray-400 mb-4" suppressHydrationWarning={true}>{plan.description}</p>
                  
                  <div className="flex items-baseline justify-center">
                    <span className="text-5xl font-bold text-white" suppressHydrationWarning={true}>{plan.price}</span>
                    {plan.period !== t('landing.pricing.free.period') && (
                      <span className="text-gray-400 ml-2" suppressHydrationWarning={true}>/{plan.period}</span>
                    )}
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-4 mb-8">
                  {plan.features.map((feature, featureIndex) => (
                    <div key={featureIndex} className="flex items-center">
                      <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center mr-3 ${
                        feature.included 
                          ? 'bg-green-500/20 text-green-400' 
                          : 'bg-gray-800 text-gray-600'
                      }`}>
                        <Check className="w-3 h-3" />
                      </div>
                      <span className={`text-sm ${
                        feature.included ? 'text-gray-300' : 'text-gray-600 line-through'
                      }`} suppressHydrationWarning={true}>
                        {feature.text}
                      </span>
                    </div>
                  ))}
                </div>

                {/* CTA Button */}
                <Link to={plan.popular ? '/signup?plan=pro' : '/signup?plan=free'} className="block cursor-pointer">
                  <Button
                    variant={plan.ctaVariant}
                    className={`w-full py-6 text-base font-medium transition-all duration-300 ${
                      plan.popular
                        ? 'btn-premium text-white'
                        : 'btn-outline-premium text-gray-300 hover:text-white hover:bg-purple-500/10 hover:border-purple-500/50'
                    }`}
                    suppressHydrationWarning={true}
                  >
                    {plan.ctaText}
                  </Button>
                </Link>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Bottom Text */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          viewport={{ once: true }}
          className="text-center mt-12"
        >
          <p className="text-sm text-gray-500" suppressHydrationWarning={true}>
            {t('landing.pricing.trial')}
          </p>
        </motion.div>
      </div>
    </section>
  );
}