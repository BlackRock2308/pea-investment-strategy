import { AlertTriangle, Activity, Layers, Shield, TrendingUp, Scale } from 'lucide-react';
import { COLORS } from '../theme/colors';

// Cartographie des risques — mise à jour décembre 2026 pour la stratégie 2027.
export const risques = [
  {
    titre: 'Concentration technologie & IA',
    icon: Layers,
    niveau: 'Élevé',
    color: COLORS.rust,
    desc: "Les 10 premières valeurs pèsent ≈ 37 % du S&P 500 et l'indice émergent est à 38 % en technologie (TSMC 15 %). Au T4 2026, le S&P 500 a perdu ≈ 12 % depuis son record. Mitigation : S&P 500 ramené à 55 %, émergents plafonnés à 15 %, Europe (8 % de technologie) portée à 30 %.",
  },
  {
    titre: 'Dollar contre euro',
    icon: Activity,
    niveau: 'Élevé',
    color: COLORS.rust,
    desc: "En 2026 l'euro a perdu ≈ 9 % (1,175 → 1,07) : plus de la moitié des +20 % d'ESE vient du dollar. La plupart des prévisions voient l'euro remonter vers 1,15 en 2027, ce qui jouerait en sens inverse. Mitigation : 30 % du portefeuille en devises européennes.",
  },
  {
    titre: 'Valorisation américaine',
    icon: AlertTriangle,
    niveau: 'Moyen',
    color: COLORS.sand,
    desc: "Deux lectures opposées : PER prévisionnel revenu à ≈ 17 (sous sa moyenne 10 ans), mais CAPE de Shiller encore ≈ 38. Tout dépend de la durabilité des bénéfices 2026. Mitigation : pas de pari, versements réguliers.",
  },
  {
    titre: 'Inflation et hausse des taux',
    icon: TrendingUp,
    niveau: 'Moyen',
    color: COLORS.sand,
    desc: "Inflation à 3,7 % aux États-Unis comme en zone euro (nov. 2026). La Fed (4,00–4,25 %) et la BCE (2,75 %) ont remonté leurs taux au second semestre. Mitigation : horizon long, aucune vente avant 2029.",
  },
  {
    titre: 'Statut des ETF synthétiques dans le PEA',
    icon: Scale,
    niveau: 'À surveiller',
    color: COLORS.sand,
    desc: "Une note du Trésor a envisagé en 2026 d'exclure du PEA les ETF à swap sur indices non européens (ESE et PAEEM seraient concernés). Le gouvernement a dit ne pas le proposer ; aucune garantie légale. Mitigation : revue annuelle en décembre, ETZ non concerné.",
  },
  {
    titre: 'Discipline personnelle',
    icon: Shield,
    niveau: 'Élevé',
    color: COLORS.rust,
    desc: "Le risque réalisé en 2026 n'a pas été le marché mais cinq mois sans versement (août à décembre). Mitigation : montant tenable (300 €, plancher 100 €), une seule décision par mois, suivi prévu / réalisé dans l'onglet Plan DCA.",
  },
];
