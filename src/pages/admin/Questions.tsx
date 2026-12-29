import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, MessageCircleQuestion, Trash2 } from 'lucide-react';
import { adminApi, type AdminQuestion, type QuestionFilter } from '@/api/admin';
import { Card, PageHeader, Toggle } from '@/components/admin/kit';
import { TextAreaField } from '@/components/forms/Field';
import { Button } from '@/components/ui/Button';
import { ProductImage } from '@/components/ui/misc';
import { cn, formatDate } from '@/utils';

const TABS: Array<{ id: QuestionFilter; label: string; empty: string }> = [
  { id: 'open', label: 'Waiting', empty: 'No questions waiting for an answer.' },
  { id: 'answered', label: 'Answered', empty: 'No answered questions yet.' },
  { id: 'all', label: 'All', empty: 'No customer questions yet.' },
];

function QuestionRow({ q }: { q: AdminQuestion }) {
  const qc = useQueryClient();
  const [answer, setAnswer] = useState(q.answer ?? '');
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'questions'] });
  const save = useMutation({
    mutationFn: (body: { answer?: string | null; isPublished?: boolean }) => adminApi.updateQuestion(q.id, body),
    onSuccess: () => void refresh(),
  });
  const remove = useMutation({ mutationFn: () => adminApi.deleteQuestion(q.id), onSuccess: () => void refresh() });
  const trimmed = answer.trim();
  const changed = trimmed !== (q.answer ?? '');
  const answered = !!q.answeredAt;

  return (
    <li className="space-y-3 rounded-2xl border border-line p-4" data-testid="question-row">
      <div className="flex flex-wrap items-start gap-3">
        <ProductImage src={q.product.imageUrl} alt="" className="size-12 shrink-0 rounded-xl bg-ivory-100" sizes="48px" />
        <div className="min-w-0 flex-1">
          <Link to={`/product/${q.product.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-forest-900 hover:underline">
            {q.product.name} <ExternalLink className="size-3.5" aria-hidden />
          </Link>
          <p className="text-xs text-charcoal-500">
            {q.name} · {formatDate(q.askedAt)}
            {answered && q.answeredAt && <> · answered {formatDate(q.answeredAt)}</>}
          </p>
        </div>
        <span className={cn('rounded-full px-2.5 py-1 text-xs font-extrabold uppercase', answered ? 'bg-mint-100 text-forest-700' : 'bg-turmeric-100 text-turmeric-800')}>
          {answered ? 'Answered' : 'Waiting'}
        </span>
      </div>
      <p className="whitespace-pre-line rounded-2xl bg-ivory-50 p-3 text-sm">{q.question}</p>
      <TextAreaField label={answered ? 'Answer' : 'Your answer'} rows={3} maxLength={1000} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" loading={save.isPending && save.variables?.answer !== undefined} disabled={!trimmed || !changed} onClick={() => save.mutate({ answer: trimmed })}>
          {answered ? 'Update answer' : 'Save answer'}
        </Button>
        <label className="flex items-center gap-2 text-sm font-bold">
          <Toggle
            checked={q.isPublished}
            label="Show on product page"
            disabled={save.isPending}
            onChange={(isPublished) => save.mutate({ isPublished })}
          />
          {q.isPublished ? 'Show on product page' : 'Hidden'}
        </label>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto text-tomato-500"
          icon={<Trash2 className="size-4" />}
          loading={remove.isPending}
          onClick={() => window.confirm(`Delete this question from ${q.name}? This can't be undone.`) && remove.mutate()}
        >
          Delete
        </Button>
      </div>
      {(save.error || remove.error) && <p className="text-sm font-semibold text-tomato-500" role="alert">{((save.error ?? remove.error) as Error).message}</p>}
    </li>
  );
}

export default function Questions() {
  const [tab, setTab] = useState<QuestionFilter>('open');
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'questions', tab], queryFn: () => adminApi.questions(tab), refetchInterval: 60_000 });
  const current = TABS.find((t) => t.id === tab)!;
  return (
    <>
      <PageHeader
        title="Product questions"
        subtitle="Customers ask from the product page; answered questions appear there publicly. The customer is notified when you answer."
      />
      <div role="tablist" aria-label="Question status" className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn('rounded-full border px-4 py-2 text-sm font-bold transition', tab === t.id ? 'border-forest-800 bg-forest-800 text-ivory-50' : 'border-line bg-white text-charcoal-700 hover:border-forest-800/40')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Card>
        {isLoading ? (
          <div className="space-y-3">
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-40 rounded-2xl" />
          </div>
        ) : data && data.length > 0 ? (
          <ol className="space-y-3">
            {data.map((q) => (
              // Keyed on the saved answer so the box resets after a save or refresh.
              <QuestionRow key={`${q.id}:${q.answeredAt ?? ''}:${q.answer ?? ''}`} q={q} />
            ))}
          </ol>
        ) : (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-charcoal-500">
            <MessageCircleQuestion className="size-8 text-charcoal-500" aria-hidden />
            {current.empty}
          </div>
        )}
      </Card>
    </>
  );
}
