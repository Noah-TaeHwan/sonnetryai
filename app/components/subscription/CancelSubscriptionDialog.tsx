import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Alert, AlertDescription } from '../ui/alert';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { subscriptionService } from '~/lib/subscription-service';
import { useAuth } from '~/lib/auth-context';
import type { UserSubscription } from '~/lib/subscription-service';

interface CancelSubscriptionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: UserSubscription;
  onCancelled: () => void;
}

const CANCELLATION_REASONS = [
  'Too expensive',
  'Not using it enough',
  'Missing features I need',
  'Found a better alternative',
  'Technical issues',
  'Temporary break',
  'Other'
];

export function CancelSubscriptionDialog({
  isOpen,
  onClose,
  subscription,
  onCancelled
}: CancelSubscriptionDialogProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  
  const [step, setStep] = useState<'confirm' | 'feedback' | 'processing'>('confirm');
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleCancel = async () => {
    if (!user) return;

    setStep('processing');
    setError(null);

    try {
      const success = await subscriptionService.cancelSubscription(user.id);
      
      if (success) {
        // 피드백 저장 (선택사항)
        if (selectedReason || feedback) {
          await saveCancellationFeedback();
        }
        
        onCancelled();
        onClose();
        resetDialog();
      } else {
        setError('Failed to cancel subscription. Please try again or contact support.');
        setStep('confirm');
      }
    } catch (err) {
      console.error('Error cancelling subscription:', err);
      setError('An error occurred while cancelling your subscription. Please try again.');
      setStep('confirm');
    }
  };

  const saveCancellationFeedback = async () => {
    try {
      // 피드백을 데이터베이스에 저장하는 로직
      // 실제 구현에서는 별도의 피드백 테이블을 만들어 저장
      console.log('Cancellation feedback:', {
        userId: user?.id,
        reason: selectedReason,
        feedback,
        subscriptionId: subscription.id,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving cancellation feedback:', error);
    }
  };

  const resetDialog = () => {
    setStep('confirm');
    setSelectedReason('');
    setFeedback('');
    setError(null);
  };

  const handleClose = () => {
    if (step !== 'processing') {
      onClose();
      resetDialog();
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const renderConfirmStep = () => (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <span>Cancel Subscription</span>
        </DialogTitle>
        <DialogDescription>
          Are you sure you want to cancel your SonnetryAI Pro subscription?
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Alert>
          <AlertDescription>
            <div className="space-y-2">
              <div className="font-medium">What happens when you cancel:</div>
              <ul className="text-sm space-y-1 ml-4">
                <li>• You'll keep Pro features until {subscription.current_period_end ? formatDate(subscription.current_period_end) : 'the end of your billing period'}</li>
                <li>• No more charges will be made to your payment method</li>
                <li>• You can resubscribe anytime to restore Pro features</li>
                <li>• Your projects and data will be preserved</li>
              </ul>
            </div>
          </AlertDescription>
        </Alert>

        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="text-sm text-gray-600 mb-2">Current Plan:</div>
          <div className="font-medium">{subscription.plan?.name}</div>
          <div className="text-sm text-gray-600">
            ${(subscription.plan?.price_monthly || 0) / 100}/month
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={handleClose}>
          Keep Subscription
        </Button>
        <Button 
          variant="destructive" 
          onClick={() => setStep('feedback')}
        >
          Continue Cancellation
        </Button>
      </DialogFooter>
    </>
  );

  const renderFeedbackStep = () => (
    <>
      <DialogHeader>
        <DialogTitle>Help Us Improve</DialogTitle>
        <DialogDescription>
          We'd love to know why you're cancelling. Your feedback helps us improve SonnetryAI.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div>
          <Label className="text-sm font-medium">
            What's the main reason for cancelling? (Optional)
          </Label>
          <div className="mt-2 space-y-2">
            {CANCELLATION_REASONS.map((reason) => (
              <label key={reason} className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="cancellation-reason"
                  value={reason}
                  checked={selectedReason === reason}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  className="text-indigo-600"
                />
                <span className="text-sm">{reason}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <Label htmlFor="feedback" className="text-sm font-medium">
            Additional feedback (Optional)
          </Label>
          <Textarea
            id="feedback"
            placeholder="Tell us more about your experience or what we could do better..."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="mt-1"
            rows={3}
          />
        </div>

        <Alert>
          <AlertDescription className="text-sm">
            This feedback is optional and will help us improve our service. 
            You can skip this step if you prefer.
          </AlertDescription>
        </Alert>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => setStep('confirm')}>
          Back
        </Button>
        <Button variant="outline" onClick={handleCancel}>
          Skip & Cancel
        </Button>
        <Button variant="destructive" onClick={handleCancel}>
          Submit & Cancel
        </Button>
      </DialogFooter>
    </>
  );

  const renderProcessingStep = () => (
    <>
      <DialogHeader>
        <DialogTitle>Cancelling Subscription</DialogTitle>
        <DialogDescription>
          Please wait while we process your cancellation...
        </DialogDescription>
      </DialogHeader>

      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-indigo-600" />
          <p className="text-sm text-gray-600">
            Processing your cancellation request...
          </p>
        </div>
      </div>
    </>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {step === 'confirm' && renderConfirmStep()}
        {step === 'feedback' && renderFeedbackStep()}
        {step === 'processing' && renderProcessingStep()}
      </DialogContent>
    </Dialog>
  );
}