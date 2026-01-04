CC=gcc
CFLAGS=-I. -DMG_ENABLE_LINES=1 -DMG_ENABLE_OPENSSL=1 -DMG_TLS=2 -pthread
LDFLAGS=-lssl -lcrypto -lX11

# Linux Agent
obsf_agent_linux: obsf_agent_linux.o cJSON.o mongoose.o
	$(CC) -o obsf_agent_linux obsf_agent_linux.o cJSON.o mongoose.o $(LDFLAGS)

obsf_agent_linux.o: obsf_agent_linux.c
	$(CC) -c obsf_agent_linux.c $(CFLAGS)

cJSON.o: cJSON.c
	$(CC) -c cJSON.c $(CFLAGS)

mongoose.o: mongoose.c
	$(CC) -c mongoose.c $(CFLAGS)

clean:
	rm -f *.o obsf_agent_linux

.PHONY: clean
