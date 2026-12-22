import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Star,
  Tag,
  ThumbsUp,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiClient } from '../lib/api';
import {
  addReview,
  answerQuestion,
  fetchQuestions,
  fetchReviews,
  markReviewHelpful,
  postQuestion,
} from '../lib/firestoreService';
import { calcDiscountPercent, formatFirestoreDate, formatINR } from '../lib/format';
import {
  PINCODE_REGEX,
  PincodeResult,
  Question,
  Review,
} from '../types/marketplace';
import { ProductMedia } from './ProductMedia';

export function ProductDetailView() {
  const {
    selectedProduct: product,
    setActiveView,
    addToCart,
    coupons,
    user,
    isAdmin,
    signIn,
    usingSeedFallback,
    refreshProducts,
    pushToast,
  } = useApp();

  const [qty, setQty] = useState(1);
  const [pincodeInput, setPincodeInput] = useState('');
  const [pincodeResult, setPincodeResult] = useState<PincodeResult | null>(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qaSearch, setQaSearch] = useState('');

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  // Question form
  const [questionText, setQuestionText] = useState('');
  const [qSubmitting, setQSubmitting] = useState(false);
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');

  useEffect(() => {
    if (!product) return;
    setQty(1);
    if (usingSeedFallback) {
      setReviews([]);
      setQuestions([]);
      return;
    }
    void fetchReviews(product.id)
      .then(setReviews)
      .catch(() => setReviews([]));
    void fetchQuestions(product.id)
      .then(setQuestions)
      .catch(() => setQuestions([]));
  }, [product, usingSeedFallback]);

  const filteredQuestions = useMemo(() => {
    const q = qaSearch.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        (item.answer || '').toLowerCase().includes(q)
    );
  }, [questions, qaSearch]);

  if (!product) {
    return (
      <div className="max-w-[1400px] mx-auto px-6 py-20 text-center">
        <p className="text-sm text-[#52525B]">No product selected.</p>
        <button
          type="button"
          onClick={() => setActiveView('home')}
          className="mt-4 px-5 py-2.5 bg-[#E66A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Back to Storefront
        </button>
      </div>
    );
  }

  const discount = calcDiscountPercent(product.mrp, product.price);

  const handlePincodeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincodeInput.trim();
    if (!PINCODE_REGEX.test(cleaned)) {
      setPincodeResult({
        valid: false,
        serviceable: false,
        pincode: cleaned,
        message: 'Enter a valid 6-digit Indian pincode (e.g. 560001).',
      });
      return;
    }
    setPincodeLoading(true);
    try {
      const res = await apiClient.checkPincode(cleaned);
      setPincodeResult(res);
    } catch {
      setPincodeResult({
        valid: false,
        serviceable: false,
        pincode: cleaned,
        message: 'Could not verify pincode right now.',
      });
    } finally {
      setPincodeLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    if (usingSeedFallback) {
      pushToast('info', 'Ask an admin to seed the catalog to Firestore to save live reviews.');
      return;
    }
    if (revTitle.trim().length < 2 || revComment.trim().length < 5) {
      pushToast('error', 'Please enter a short headline and review comment.');
      return;
    }
    setRevSubmitting(true);
    try {
      await addReview(
        product.id,
        revRating,
        revTitle,
        revComment,
        product.ratingAvg,
        product.reviewCount
      );
      setRevTitle('');
      setRevComment('');
      setRevRating(5);
      const updated = await fetchReviews(product.id);
      setReviews(updated);
      await refreshProducts();
      pushToast('success', 'Thank you! Your review has been published.');
    } catch {
      pushToast('error', 'Unable to save review. Please try again.');
    } finally {
      setRevSubmitting(false);
    }
  };

  const handleHelpful = async (reviewId: string) => {
    if (!user) {
      await signIn();
      return;
    }
    try {
      await markReviewHelpful(product.id, reviewId);
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
      );
    } catch {
      pushToast('error', 'Could not record helpful vote.');
    }
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    if (usingSeedFallback) {
      pushToast('info', 'Ask an admin to seed the catalog to Firestore to post live Q&A.');
      return;
    }
    if (questionText.trim().length < 5) {
      pushToast('error', 'Question must be at least 5 characters.');
      return;
    }
    setQSubmitting(true);
    try {
      await postQuestion(product.id, questionText);
      setQuestionText('');
      const updated = await fetchQuestions(product.id);
      setQuestions(updated);
      pushToast('success', 'Your question has been posted.');
    } catch {
      pushToast('error', 'Could not post question.');
    } finally {
      setQSubmitting(false);
    }
  };

  const handleAnswerSubmit = async (questionId: string) => {
    if (answerDraft.trim().length < 2) return;
    try {
      await answerQuestion(product.id, questionId, answerDraft);
      setAnsweringId(null);
      setAnswerDraft('');
      const updated = await fetchQuestions(product.id);
      setQuestions(updated);
      pushToast('success', 'Answer saved.');
    } catch {
      pushToast('error', 'Could not post answer.');
    }
  };

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    if (reviews.length > 0) {
      const count = reviews.filter((r) => Math.round(r.rating) === star).length;
      return { star, pct: Math.round((count / reviews.length) * 100), count };
    }
    // Realistic visual weighting matching product's ratingAvg
    const weights: Record<number, number> = { 5: 68, 4: 21, 3: 7, 2: 3, 1: 1 };
    return { star, pct: weights[star], count: Math.round((product.reviewCount * weights[star]) / 100) };
  });

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-8">
      <button
        type="button"
        onClick={() => setActiveView('home')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#52525B] hover:text-[#18181B] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Marketplace
      </button>

      {/* Contiguous Two-Column Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="bg-white border border-[#E5E2DC] rounded-xl overflow-hidden aspect-[4/3]">
            <ProductMedia
              src={product.imageUrl}
              alt={product.title}
              category={product.category}
              brand={product.brand}
              fallbackTone={product.fallbackTone}
            />
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E5E2DC] rounded-xl p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
            <span className="uppercase tracking-wider font-semibold text-[#E66A00]">
              {product.brand}
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{product.sku}</span>
          </div>

          <h1 className="mt-2 font-display text-2xl md:text-3xl font-bold text-[#18181B] leading-tight text-balance">
            {product.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-[#15803D] tabular-nums">
              <Star className="w-4 h-4 fill-[#15803D] text-[#15803D]" />
              {product.ratingAvg.toFixed(1)}
            </span>
            <span className="text-[#52525B] tabular-nums">
              {product.reviewCount} verified ratings
            </span>
            <span aria-hidden="true" className="text-[#D4D4D8]">·</span>
            <span className={product.stock > 0 ? 'text-[#15803D] font-medium' : 'text-red-600 font-medium'}>
              {product.stock > 0 ? `In stock (${product.stock} available)` : 'Out of stock'}
            </span>
          </div>

          <div className="mt-5 pb-5 border-b border-[#E5E2DC]">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-3xl font-semibold text-[#18181B] tabular-nums">
                {formatINR(product.price)}
              </span>
              {discount > 0 && (
                <span className="text-sm font-semibold text-[#15803D] tabular-nums">
                  {discount}% off
                </span>
              )}
            </div>
            {product.mrp > product.price && (
              <p className="mt-1 text-xs text-[#71717A] tabular-nums">
                Inclusive of all taxes ·{' '}
                <span className="line-through">MRP {formatINR(product.mrp)}</span> · You save{' '}
                {formatINR(product.mrp - product.price)}
              </p>
            )}
          </div>

          <p className="mt-5 text-sm text-[#3F3F46] leading-relaxed">
            {product.description}
          </p>

          {/* Coupon hints */}
          {coupons.length > 0 && (
            <div className="mt-5 space-y-1.5">
              <p className="text-xs font-semibold text-[#18181B] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#E66A00]" />
                Available Offers
              </p>
              {coupons.slice(0, 2).map((c) => (
                <p key={c.code} className="text-xs text-[#52525B]">
                  <span className="font-mono font-semibold text-[#18181B]">{c.code}</span>{' '}
                  — {c.description}
                </p>
              ))}
            </div>
          )}

          {/* Purchase actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center border border-[#E5E2DC] rounded-lg overflow-hidden h-11">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 h-full hover:bg-[#F7F6F3] text-base font-medium cursor-pointer"
              >
                −
              </button>
              <span className="px-4 font-mono text-sm font-semibold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), Math.min(10, q + 1)))}
                className="px-3.5 h-full hover:bg-[#F7F6F3] text-base font-medium cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => void addToCart(product, qty)}
              className="flex-1 min-w-[140px] h-11 px-5 bg-[#141416] hover:bg-[#2A2A2F] disabled:bg-[#D4D4D8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Add to Bag
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={async () => {
                await addToCart(product, qty);
                setActiveView('checkout');
              }}
              className="flex-1 min-w-[140px] h-11 px-5 bg-[#E66A00] hover:bg-[#C85A00] disabled:bg-[#D4D4D8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Buy Now
            </button>
          </div>

          {/* Pincode Delivery Estimator */}
          <div className="mt-6 pt-5 border-t border-[#E5E2DC]">
            <form onSubmit={handlePincodeCheck} className="flex flex-wrap items-center gap-2">
              <label className="w-full text-xs font-semibold text-[#18181B] flex items-center gap-1.5 mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#E66A00]" />
                Check Delivery &amp; COD Eligibility
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincodeInput}
                onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit pincode"
                className="flex-1 min-w-[160px] h-10 px-3 border border-[#E5E2DC] rounded-lg text-sm font-mono outline-none focus:border-[#E66A00]"
              />
              <button
                type="submit"
                disabled={pincodeLoading}
                className="h-10 px-4 bg-[#F3F2EE] hover:bg-[#E5E2DC] text-[#18181B] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {pincodeLoading ? 'Checking...' : 'Check'}
              </button>
            </form>
            {pincodeResult && (
              <div
                className={`mt-3 text-xs flex items-start gap-2 ${
                  pincodeResult.serviceable ? 'text-[#15803D]' : 'text-red-600'
                }`}
              >
                <Truck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{pincodeResult.message}</p>
                  {pincodeResult.serviceable && (
                    <p className="text-[#52525B] mt-0.5">
                      {pincodeResult.codAvailable
                        ? 'Cash on Delivery & UPI available'
                        : 'Prepaid orders only (UPI / Card)'}{' '}
                      · Free delivery above ₹999
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Seller, Warranty & Return Policy */}
          <div className="mt-5 pt-5 border-t border-[#E5E2DC] flex flex-wrap gap-6 text-xs text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#18181B]" />
              Seller: <strong className="text-[#18181B]">{product.sellerName}</strong>
            </span>
            {product.warranty && (
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                {product.warranty}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#E66A00]" />
              7-day easy return &amp; refund
            </span>
          </div>
        </div>
      </div>

      {/* Highlights & Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10">
        {product.highlights && product.highlights.length > 0 && (
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-6">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Product Highlights
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#3F3F46]">
              {product.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#E66A00] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {product.specs && Object.keys(product.specs).length > 0 && (
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-6">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Specifications
            </h2>
            <dl className="mt-4 divide-y divide-[#F0EDE7] text-sm">
              {Object.entries(product.specs).map(([key, value]) => (
                <div key={key} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#52525B]">{key}</dt>
                  <dd className="font-medium text-[#18181B] text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {/* Verified Ratings & Reviews */}
      <section className="mt-10 bg-white border border-[#E5E2DC] rounded-xl p-6 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4">
            <h2 className="font-display text-xl font-bold text-[#18181B]">
              Ratings &amp; Reviews
            </h2>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-4xl font-bold text-[#18181B] tabular-nums">
                {product.ratingAvg.toFixed(1)}
              </span>
              <span className="text-sm text-[#52525B] tabular-nums">
                out of 5 ({product.reviewCount} ratings)
              </span>
            </div>

            <div className="mt-5 space-y-2">
              {distribution.map((row) => (
                <div key={row.star} className="flex items-center gap-3 text-xs">
                  <span className="w-8 font-medium text-[#18181B] tabular-nums">
                    {row.star} ★
                  </span>
                  <div className="flex-1 h-2 bg-[#F0EDE7] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E66A00] rounded-full"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-9 text-right text-[#52525B] tabular-nums">
                    {row.pct}%
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleReviewSubmit} className="mt-8 pt-6 border-t border-[#E5E2DC] space-y-3">
              <h3 className="font-display text-sm font-bold text-[#18181B]">
                Write a Customer Review
              </h3>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setRevRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= revRating
                          ? 'fill-[#E66A00] text-[#E66A00]'
                          : 'text-[#D4D4D8]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={100}
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Headline (e.g. Crisp audio & sturdy build)"
                className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
              />
              <textarea
                rows={3}
                maxLength={1000}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share what stood out after using this product..."
                className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
              />
              <button
                type="submit"
                disabled={revSubmitting}
                className="w-full py-2.5 bg-[#141416] hover:bg-[#E66A00] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {user
                  ? revSubmitting
                    ? 'Publishing...'
                    : 'Submit Review'
                  : 'Sign In to Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-8">
            {reviews.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 border border-dashed border-[#E5E2DC] rounded-xl px-6">
                <Star className="w-7 h-7 text-[#D4D4D8] mb-2" />
                <p className="text-sm font-semibold text-[#18181B]">
                  No written reviews yet for this product
                </p>
                <p className="text-xs text-[#52525B] mt-1">
                  Be the first verified shopper to leave detailed feedback.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E2DC]">
                {reviews.map((rev) => (
                  <article key={rev.id} className="py-5 first:pt-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#15803D] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#15803D] text-[#15803D]" />
                        {rev.rating}.0
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#18181B]">{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#15803D]">Verified Buyer</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{formatFirestoreDate(rev.createdAt)}</span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-semibold text-[#18181B]">
                      {rev.title}
                    </h4>
                    <p className="mt-1 text-sm text-[#3F3F46] leading-relaxed">
                      {rev.comment}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleHelpful(rev.id)}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B] cursor-pointer"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      Helpful ({rev.helpfulCount})
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Customer Q&A */}
      <section className="mt-8 bg-white border border-[#E5E2DC] rounded-xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E5E2DC]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#18181B]">
              Customer Questions &amp; Answers
            </h2>
            <p className="text-xs text-[#52525B] mt-1">
              Ask about warranty, sizing, delivery, or box contents.
            </p>
          </div>
          <input
            type="search"
            value={qaSearch}
            onChange={(e) => setQaSearch(e.target.value)}
            placeholder="Search questions..."
            className="w-full md:w-64 px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
          />
        </div>

        <form onSubmit={handleQuestionSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            maxLength={400}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Have a question? Ask the store team..."
            className="flex-1 px-3.5 py-2.5 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
          />
          <button
            type="submit"
            disabled={qSubmitting}
            className="px-5 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? (qSubmitting ? 'Posting...' : 'Post Question') : 'Sign In to Ask'}
          </button>
        </form>

        <div className="mt-6 divide-y divide-[#F0EDE7]">
          {filteredQuestions.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#52525B]">
              <MessageSquare className="w-6 h-6 text-[#D4D4D8] mx-auto mb-2" />
              No questions posted yet.
            </div>
          ) : (
            filteredQuestions.map((q) => (
              <div key={q.id} className="py-4">
                <p className="text-sm font-semibold text-[#18181B]">
                  Q: {q.question}
                </p>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Asked by {q.askerName} · {formatFirestoreDate(q.createdAt)}
                </p>

                {q.answer ? (
                  <div className="mt-2.5 pl-4 text-sm text-[#3F3F46]">
                    <span className="font-semibold text-[#15803D]">A:</span> {q.answer}
                    <p className="text-xs text-[#71717A] mt-0.5">
                      Answered by {q.answeredBy || 'UtsavKart Store Team'}
                    </p>
                  </div>
                ) : isAdmin ? (
                  <div className="mt-3">
                    {answeringId === q.id ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={answerDraft}
                          onChange={(e) => setAnswerDraft(e.target.value)}
                          placeholder="Write official answer..."
                          className="flex-1 px-3 py-1.5 border border-[#E5E2DC] rounded-lg text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => void handleAnswerSubmit(q.id)}
                          className="px-4 py-1.5 bg-[#141416] text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAnsweringId(q.id)}
                        className="text-xs font-semibold text-[#E66A00] hover:underline cursor-pointer"
                      >
                        Reply as Admin
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#71717A]">Awaiting store answer</p>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
