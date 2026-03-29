import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Loader2, 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  Mail, 
  Phone, 
  FileText,
  MapPin,
  MessageCircle,
  Scissors
} from 'lucide-react';
import { format, addDays, isWeekend, parseISO, startOfDay } from 'date-fns';
import { nl } from 'date-fns/locale';

const services = [
  { id: 'knippen-stylen', name: 'Knippen + stylen (wax)', price: '€26', duration: 30 },
  { id: 'knippen-baard', name: 'Knippen + baard stylen/scheren', price: '€37,50', duration: 45 },
  { id: 'senioren', name: 'Senioren 65+ knippen + stylen', price: '€22', duration: 30 },
  { id: 'tondeuse', name: 'Alles één lengte/kaalscheren', price: '€19', duration: 20 },
  { id: 'baard', name: 'Baard stylen of scheren', price: '€20', duration: 15 },
  { id: 'baard-nek', name: 'Baard + neklijnen bijwerken', price: '€21', duration: 20 },
  { id: 'jong-tm11', name: 'Jongens t/m 11 jaar', price: '€21', duration: 25 },
  { id: 'jong-12-13', name: 'Jongens 12-13 jaar', price: '€25', duration: 30 },
];

const timeSlots = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'
];

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export function Booking() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    service: '',
    date: '',
    time: '',
    notes: '',
  });
  
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch booked slots when date changes
  useEffect(() => {
    if (selectedDate) {
      fetchBookedSlots(selectedDate);
    }
  }, [selectedDate]);

  const fetchBookedSlots = async (date: Date) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const response = await fetch(`${API_URL}/appointments/public?date=${dateStr}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch slots');
      }
      
      const data = await response.json();
      setBookedSlots(data.map((apt: any) => apt.time));
    } catch (err) {
      console.error('Error fetching slots:', err);
      setBookedSlots([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date) {
      setFormData(prev => ({ 
        ...prev, 
        date: format(date, 'yyyy-MM-dd'),
        time: '' 
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Er is iets misgegaan');
      }

      setShowSuccess(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        service: '',
        date: '',
        time: '',
        notes: '',
      });
      setSelectedDate(undefined);
      setBookedSlots([]);
    } catch (err: any) {
      setError(err.message || 'Er is iets misgegaan. Probeer het opnieuw.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = () => {
    return (
      formData.name &&
      formData.email &&
      formData.service &&
      formData.date &&
      formData.time
    );
  };

  const isDateDisabled = (date: Date) => {
    const today = startOfDay(new Date());
    return date < today || isWeekend(date);
  };

  const isSlotAvailable = (slot: string) => {
    return !bookedSlots.includes(slot);
  };

  const selectedService = services.find(s => s.id === formData.service);

  return (
    <section className="w-full py-24 bg-[#faf9f7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[#d4af37] text-sm font-semibold tracking-widest uppercase">
            Afspraak Maken
          </span>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1a1a1a] mt-4 mb-6 logo-font">
            Reserveer Je Plek
          </h2>
          <p className="text-lg text-stone-600">
            Maak eenvoudig een afspraak online. Wij knippen maandag, dinsdag, 
            vrijdag en zaterdag op afspraak.
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Form */}
          <div className="lg:col-span-3">
            <Card className="shadow-xl border-0">
              <div className="bg-gradient-to-r from-[#6b0f1a] to-[#8b1523] p-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-3">
                  <CalendarIcon className="h-6 w-6 text-[#d4af37]" />
                  Jouw Afspraak
                </h3>
              </div>
              <CardContent className="p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Name & Email */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-stone-700 font-medium flex items-center gap-2">
                        <User className="h-4 w-4 text-[#6b0f1a]" />
                        Naam *
                      </Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Jouw naam"
                        required
                        className="border-stone-300 focus:border-[#6b0f1a] focus:ring-[#6b0f1a]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-stone-700 font-medium flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[#6b0f1a]" />
                        E-mail *
                      </Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="jouw@email.nl"
                        required
                        className="border-stone-300 focus:border-[#6b0f1a] focus:ring-[#6b0f1a]"
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <Label className="text-stone-700 font-medium flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#6b0f1a]" />
                      Telefoon
                    </Label>
                    <Input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="06-85171198"
                      className="border-stone-300 focus:border-[#6b0f1a] focus:ring-[#6b0f1a]"
                    />
                  </div>

                  {/* Service */}
                  <div className="space-y-2">
                    <Label className="text-stone-700 font-medium flex items-center gap-2">
                      <Scissors className="h-4 w-4 text-[#6b0f1a]" />
                      Behandeling *
                    </Label>
                    <Select
                      value={formData.service}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, service: value, time: '' }))}
                    >
                      <SelectTrigger className="border-stone-300 focus:border-[#6b0f1a] focus:ring-[#6b0f1a]">
                        <SelectValue placeholder="Kies een behandeling" />
                      </SelectTrigger>
                      <SelectContent>
                        {services.map((service) => (
                          <SelectItem key={service.id} value={service.id}>
                            <div className="flex items-center justify-between w-full gap-8">
                              <span>{service.name}</span>
                              <span className="text-[#6b0f1a] font-semibold">{service.price}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Date */}
                  <div className="space-y-3">
                    <Label className="text-stone-700 font-medium flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4 text-[#6b0f1a]" />
                      Datum *
                    </Label>
                    <div className="border rounded-xl p-4 bg-white">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={handleDateSelect}
                        disabled={isDateDisabled}
                        fromDate={new Date()}
                        toDate={addDays(new Date(), 60)}
                        locale={nl}
                        className="mx-auto"
                      />
                    </div>
                    {selectedDate && (
                      <p className="text-sm text-[#6b0f1a] font-medium">
                        Geselecteerd: {format(selectedDate, 'EEEE d MMMM yyyy', { locale: nl })}
                      </p>
                    )}
                  </div>

                  {/* Time */}
                  {selectedDate && (
                    <div className="space-y-3">
                      <Label className="text-stone-700 font-medium flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#6b0f1a]" />
                        Tijd *
                      </Label>
                      
                      {/* Legend */}
                      <div className="flex gap-4 text-xs">
                        <span className="flex items-center gap-1">
                          <span className="w-3 h-3 rounded bg-[#6b0f1a]"></span>
                          Geselecteerd
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-3 h-3 rounded bg-stone-200"></span>
                          Bezet
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-3 h-3 rounded border border-stone-300"></span>
                          Vrij
                        </span>
                      </div>

                      {isLoading ? (
                        <div className="flex items-center gap-2 text-stone-500 py-4">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Tijden laden...
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                          {timeSlots.map((slot) => {
                            const isBooked = !isSlotAvailable(slot);
                            const isSelected = formData.time === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={isBooked}
                                onClick={() => setFormData(prev => ({ ...prev, time: slot }))}
                                className={`
                                  px-2 py-2 rounded-lg text-sm font-medium transition-all
                                  ${isSelected
                                    ? 'bg-[#6b0f1a] text-white'
                                    : isBooked
                                      ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                                      : 'bg-white border border-stone-300 text-stone-700 hover:border-[#6b0f1a] hover:text-[#6b0f1a]'
                                  }
                                `}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Notes */}
                  <div className="space-y-2">
                    <Label className="text-stone-700 font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#6b0f1a]" />
                      Opmerkingen
                    </Label>
                    <Textarea
                      value={formData.notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Bijzonderheden of wensen..."
                      rows={3}
                      className="border-stone-300 focus:border-[#6b0f1a] focus:ring-[#6b0f1a]"
                    />
                  </div>

                  {/* Error */}
                  {error && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                      {error}
                    </div>
                  )}

                  {/* Submit */}
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full bg-[#6b0f1a] hover:bg-[#8b1523] text-white font-semibold py-6"
                    disabled={!isFormValid() || isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Bezig met verwerken...
                      </>
                    ) : (
                      'Afspraak Bevestigen'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Info Side */}
          <div className="lg:col-span-2 space-y-6">
            {/* Contact Info */}
            <Card className="shadow-lg border-0 overflow-hidden">
              <div className="bg-[#d4af37] p-4">
                <h3 className="text-lg font-bold text-[#1a1a1a] flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Contact
                </h3>
              </div>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#6b0f1a] mt-0.5" />
                  <div>
                    <p className="font-medium text-[#1a1a1a]">Barbershop Mo&Ma</p>
                    <p className="text-stone-600">W. J. Tuijnstraat 14A</p>
                    <p className="text-stone-600">1131 ZJ Volendam</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-[#6b0f1a]" />
                  <a href="tel:0685171198" className="text-[#1a1a1a] hover:text-[#6b0f1a]">
                    06-85171198
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#6b0f1a]" />
                  <a href="mailto:info@barbershopmo-ma.nl" className="text-[#1a1a1a] hover:text-[#6b0f1a]">
                    info@barbershopmo-ma.nl
                  </a>
                </div>
              </CardContent>
            </Card>

            {/* Opening Hours */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5 text-[#d4af37]" />
                  Openingstijden
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between py-1">
                  <span className="text-stone-600">Maandag</span>
                  <span className="font-medium">10:00 - 18:00</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-stone-600">Dinsdag - Vrijdag</span>
                  <span className="font-medium">09:00 - 18:00</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-stone-600">Zaterdag</span>
                  <span className="font-medium">08:00 - 17:00</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-stone-600">Zondag</span>
                  <span className="text-stone-400">Gesloten</span>
                </div>
                <div className="mt-4 pt-4 border-t border-stone-100">
                  <Badge variant="secondary" className="bg-[#6b0f1a]/10 text-[#6b0f1a]">
                    Ma, Di, Vr, Za: Op afspraak
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Afspraak Info */}
            <Card className="shadow-lg border-0 bg-gradient-to-br from-[#6b0f1a] to-[#8b1523] text-white">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold mb-4">Afspraak Maken</h3>
                <p className="text-stone-300 text-sm mb-4">
                  U kunt op verschillende manieren een afspraak maken:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-[#d4af37]" />
                    Online via deze website
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-[#d4af37]" />
                    WhatsApp bericht
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-[#d4af37]" />
                    Telefonisch
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <DialogTitle className="text-center text-2xl">Afspraak Bevestigd!</DialogTitle>
            <DialogDescription className="text-center">
              Bedankt voor je afspraak bij Mo&Ma!
              <br /><br />
              {selectedService && (
                <div className="bg-[#faf9f7] rounded-lg p-4 text-left space-y-2 text-sm">
                  <p><strong>Behandeling:</strong> {selectedService.name}</p>
                  <p><strong>Prijs:</strong> {selectedService.price}</p>
                  {formData.date && (
                    <p><strong>Datum:</strong> {format(parseISO(formData.date), 'EEEE d MMMM yyyy', { locale: nl })}</p>
                  )}
                  {formData.time && <p><strong>Tijd:</strong> {formData.time}</p>}
                </div>
              )}
              <br />
              <span className="text-stone-600">
                We zien je graag in onze barbershop!
              </span>
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <Button 
              onClick={() => setShowSuccess(false)} 
              className="w-full bg-[#6b0f1a] hover:bg-[#8b1523]"
            >
              Sluiten
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
