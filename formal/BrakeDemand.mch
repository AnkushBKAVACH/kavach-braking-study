MACHINE BrakeDemand
SETS
  MODE = {coast, service, emergency}
VARIABLES
  mode, prior, sb, eb, failed
INVARIANT
  mode : MODE & prior : MODE &
  sb : BOOL & eb : BOOL & failed : BOOL &
  (mode = emergency <=>
    (prior = emergency or eb = TRUE or
     ((prior = service or sb = TRUE) & failed = TRUE))) &
  (mode = coast <=> (prior = coast & sb = FALSE & eb = FALSE)) &
  (prior = service => mode /= coast) &
  (prior = emergency => mode = emergency)
INITIALISATION
  mode, prior, sb, eb, failed := coast, coast, FALSE, FALSE, FALSE
OPERATIONS
  Sample(ss,ee,ff) =
    PRE ss : BOOL & ee : BOOL & ff : BOOL THEN
      IF mode = emergency or ee = TRUE or
         ((mode = service or ss = TRUE) & ff = TRUE) THEN
        mode, prior, sb, eb, failed := emergency, mode, ss, ee, ff
      ELSIF mode = service or ss = TRUE THEN
        mode, prior, sb, eb, failed := service, mode, ss, ee, ff
      ELSE
        mode, prior, sb, eb, failed := coast, mode, ss, ee, ff
      END
    END
END
